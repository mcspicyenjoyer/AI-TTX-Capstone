using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

// Compiled only by test:windows --launcher, never distributed. The private desktop
// has no connection to the interactive display. Do not initialise WinForms first.
internal static class Check
{
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr CreateDesktop(string name, IntPtr device, IntPtr mode, uint flags, uint access, IntPtr security);
    [DllImport("user32.dll")]
    private static extern bool SetThreadDesktop(IntPtr desktop);
    private const BindingFlags Members = BindingFlags.Instance | BindingFlags.NonPublic;
    private const BindingFlags Helpers = BindingFlags.Static | BindingFlags.NonPublic;
    private static readonly JavaScriptSerializer Json = new JavaScriptSerializer();
    private static int prompts, aiPrompts;
    private static bool checkedNetwork, firstNetwork;
    private static string accessPath, code;
    private static Exception promptError;

    private class Failed : Exception { internal Failed(string message) : base(message) { } }
    private static void Expect(bool valid, string message)
    {
        if (!valid) throw new Failed(message);
    }

    private static int Main(string[] args)
    {
        try
        {
            if (Path.GetFileName(Assembly.GetExecutingAssembly().Location) == "codex.exe")
                return FakeCodex(args);
            // Create windows and menus and access their own objects, never switch desktops.
            var desktop = CreateDesktop("ttx-" + Guid.NewGuid().ToString("N"), IntPtr.Zero, IntPtr.Zero, 0, 0xc7, IntPtr.Zero);
            Expect(desktop != IntPtr.Zero && SetThreadDesktop(desktop), "A private test desktop is not available.");
            bool settingsOnly = args.Length == 1 && args[0] == "--network-settings";
            CheckWindow(settingsOnly);
            Console.WriteLine("Launcher: detected adapters, link preview, copy, direct HTTP, optional HTTPS, private pipe and cancellation passed.");
            if (!settingsOnly)
                Console.WriteLine("Launcher: AI selected first, missing helper, simulated sign-in, failed check, offline fallback, private first sign-in, restart, recovery and shutdown passed. No browser opened.");
            return 0;
        }
        catch (Exception error)
        {
            Console.Error.WriteLine(error is Failed ? error.Message : error.GetType().Name);
            return 1;
        }
    }

    // Only the disposable profile gets a test double. It cannot contact a provider,
    // use a real account or pass the AI helper's isolation check.
    private static int FakeCodex(string[] args)
    {
        var marker = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "signed-in");
        if (args.SequenceEqual(new[] { "--version" }))
        {
            Console.WriteLine("codex-cli 0.1.0");
            return 0;
        }
        if (!args.Take(3).SequenceEqual(new[] { "-c", "forced_login_method=\"chatgpt\"", "login" }))
            return 1;
        if (args.Length == 3 && !File.Exists(marker))
        {
            File.WriteAllText(marker, "Test only");
            return 0;
        }
        if (args.Length != 4 || args[3] != "status" || !File.Exists(marker)) return 1;
        Console.Error.WriteLine("Logged in using ChatGPT");
        return 0;
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    private static void CheckWindow(bool settingsOnly)
    {
        var root = AppDomain.CurrentDomain.BaseDirectory;
        var temporary = Path.GetFullPath(Path.Combine(root, "..")).TrimEnd('\\');
        var local = Path.Combine(temporary, "LauncherProfile");
        Expect(Path.GetTempPath().TrimEnd('\\') == temporary && Path.GetFileName(temporary).StartsWith("ttx-") &&
            !Directory.Exists(local), "Use the separate ZIP test profile.");
        Directory.CreateDirectory(local);
        foreach (string name in new[] { "LOCALAPPDATA", "USERPROFILE", "APPDATA" }) Environment.SetEnvironmentVariable(name, local);
        accessPath = Path.Combine(local, "TTX Platform", "Data", "demo-access.json");
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var type = Assembly.LoadFrom(Path.Combine(root, "TTX Platform.exe")).GetType("Launcher");
        // Without the launcher's outer message loop, closing the first dialog
        // removes the UI context and the next async check resumes on a worker.
        Exception failure = null;
        EventHandler start = null;
        start = delegate {
            Application.Idle -= start;
            try { CheckControls(type, temporary, settingsOnly); }
            catch (Exception error) { failure = error; }
            finally { Application.ExitThread(); }
        };
        Application.Idle += start;
        Application.Run();
        if (failure != null) throw failure;
    }

    private static void CheckControls(Type type, string temporary, bool settingsOnly)
    {
        using (var timer = new System.Windows.Forms.Timer { Interval = 60 })
        {
            timer.Tick += delegate { CheckPrompt(); };
            timer.Start();
            CheckNetwork(type);
            if (settingsOnly) return;
            CheckFirstNetwork(type, temporary);
            Open(type);
            Open(type, true, true);
            File.Move(accessPath, accessPath + ".backup");
            Open(type, false);
            File.Move(accessPath + ".backup", accessPath);
            Open(type);
        }
    }

    // Select Local network on first use, but cancel before binding an address.
    private static void CheckFirstNetwork(Type type, string temporary)
    {
        var original = Environment.GetEnvironmentVariable("LOCALAPPDATA");
        var local = Path.Combine(temporary, "NetworkProfile");
        int opened = 0;
        Action<string> capture = delegate { opened++; };
        using (var window = (Form)Activator.CreateInstance(type, Members, null, new object[] { capture }, null))
        {
            try
            {
                Directory.CreateDirectory(local);
                Environment.SetEnvironmentVariable("LOCALAPPDATA", local);
                accessPath = Path.Combine(local, "TTX Platform", "Data", "demo-access.json");
                firstNetwork = true;
                checkedNetwork = false;
                window.Show();
                var assistance = (CheckBox)type.GetField("assistance", Members).GetValue(window);
                var start = (Button)type.GetField("local", Members).GetValue(window);
                var network = (Button)type.GetField("network", Members).GetValue(window);
                var open = (Button)type.GetField("open", Members).GetValue(window);
                Expect(assistance.Visible && assistance.Checked && start.Visible && network.Visible && !open.Visible &&
                    type.GetField("server", Members).GetValue(window) == null, "AI must be selected before choosing where to open the exercise.");
                network.PerformClick();
                if (promptError != null) throw promptError;
                Expect(checkedNetwork && opened == 0 && prompts == 0 && !File.Exists(accessPath),
                    "Cancelling network setup should not create an account or open a browser.");
                StartLocal(type, window, start);
                Expect(aiPrompts == 1 && opened == 0 && !File.Exists(accessPath) && assistance.Visible && assistance.Checked &&
                    start.Enabled && network.Enabled && type.GetField("server", Members).GetValue(window) == null,
                    "Closing AI setup must return to the launcher without opening an exercise.");
                StartLocal(type, window, start);
                var status = (Label)type.GetField("status", Members).GetValue(window);
                Expect(aiPrompts == 5, "Expected five AI setup prompts. Saw " + aiPrompts + ".");
                Expect(!assistance.Checked, "Continuing without AI did not clear the AI choice.");
                Expect(status.Text.Contains("AI is off."), "Offline startup failed. Launcher status: " + status.Text);
                Expect(prompts == 1, "Expected one first-use confirmation. Saw " + prompts + ".");
                Expect(opened == 1, "Expected one browser handoff. Saw " + opened + ".");
                Expect(open.Visible && !start.Visible, "Offline startup did not switch to Open exercise.");
                open.PerformClick();
                Expect(opened == 2 && prompts == 1 && aiPrompts == 5, "Open exercise must reopen the existing session without restarting.");
            }
            finally
            {
                type.GetMethod("StopService", Members).Invoke(window, null);
                firstNetwork = false;
                prompts = 0;
                code = null;
                Environment.SetEnvironmentVariable("LOCALAPPDATA", original);
                accessPath = Path.Combine(original, "TTX Platform", "Data", "demo-access.json");
            }
        }
    }

    private static void StartLocal(Type type, Form window, Button start)
    {
        var clock = Stopwatch.StartNew();
        start.PerformClick();
        while ((bool)type.GetField("busy", Members).GetValue(window) && promptError == null && clock.ElapsedMilliseconds < 45000)
        {
            Application.DoEvents();
            Thread.Sleep(15);
        }
        if (promptError != null) throw promptError;
        Expect(!(bool)type.GetField("busy", Members).GetValue(window), "The launcher did not finish checking AI.");
    }

    private static void CheckNetwork(Type type)
    {
        var checkIp = type.GetMethod("IsPrivateAddress", Helpers);
        foreach (string ip in new[] { "10.0.0.1", "172.16.0.2", "172.31.0.3", "192.168.1.4" })
            Expect((bool)checkIp.Invoke(null, new object[] { IPAddress.Parse(ip) }), "A private address was rejected.");
        foreach (string ip in new[] { "127.0.0.1", "0.0.0.0", "169.254.0.1", "172.15.1.1", "172.32.1.1", "192.0.2.1", "::1", "::ffff:10.0.0.1" })
            Expect(!(bool)checkIp.Invoke(null, new object[] { IPAddress.Parse(ip) }), "Only private IPv4 addresses are allowed.");

        var validName = type.GetMethod("ValidName", Helpers);
        const string host = "192.168.1.4";
        foreach (string name in new[] { "", host, "ttx-1.office.example" })
            Expect((bool)validName.Invoke(null, new object[] { name, host }), "A certificate name was rejected.");
        foreach (string name in new[] { "localhost", "a.localhost", "192.168.1.3", "a.b:8", "a.b/", "*.example", "x@a.b", "a-.b", "a..b" })
            Expect(!(bool)validName.Invoke(null, new object[] { name, host }), "Unexpected certificate name.");

        var setup = new { address = host, name = "ttx.office.example", port = 8443,
            pfxPath = @"C:\Example host\server.pfx", passphrase = "sample\u00e9" };
        var settingsType = type.GetNestedType("NetworkSettings", BindingFlags.NonPublic);
        var settings = Json.Deserialize(Json.Serialize(setup), settingsType);
        var url = (string)settingsType.GetMethod("ParticipantUrl", Members).Invoke(settings, null);
        Expect(url == "https://ttx.office.example:8443/", "Incorrect participant address.");
        using (var input = new MemoryStream())
        {
            settingsType.GetMethod("Send", Members).Invoke(settings, new object[] { input });
            using (var reader = new StringReader(Encoding.ASCII.GetString(input.ToArray())))
            {
                var data = Encoding.UTF8.GetString(Convert.FromBase64String(reader.ReadLine()));
                var fields = Json.Deserialize<Dictionary<string, object>>(data);
                Expect(reader.ReadLine() == null && fields.Count == 5 &&
                    (string)fields["address"] == host && (string)fields["name"] == setup.name &&
                    (int)fields["port"] == setup.port && (string)fields["pfxPath"] == setup.pfxPath &&
                    (string)fields["passphrase"] == setup.passphrase &&
                    settingsType.GetField("passphrase").GetValue(settings) == null &&
                    settingsType.GetField("pfxPath").GetValue(settings) == null, "Incorrect private startup message.");
            }
        }
        var ready = type.GetMethod("Ready", Helpers);
        const string line = "TTX_READY 3000 offline";
        ready.Invoke(null, new object[] { line + " " + url, url });
        foreach (var wrong in new[] { "", "http://ttx.office.example:8443/", url + "?pass", "https://another.example:8443/" })
        {
            try
            {
                ready.Invoke(null, new object[] { line + (wrong.Length == 0 ? "" : " " + wrong), url });
                throw new Failed("Unexpected address was accepted.");
            }
            catch (TargetInvocationException error) { if (!(error.InnerException is InvalidOperationException)) throw; }
        }
        Action<string> neverOpen = delegate { throw new Failed("Network setup must not open a browser."); };
        using (var window = (Form)Activator.CreateInstance(type, Members, null, new object[] { neverOpen }, null))
        {
            var handle = window.Handle;
            var chosen = type.GetMethod("ChooseNetwork", Members).Invoke(window, null);
            if (promptError != null) throw promptError;
            Expect(checkedNetwork && chosen == null, "Cancelling network setup did not discard the settings.");
            // Exercise the real dialog with an example address. Do not bind a port on this PC.
            var choices = new List<KeyValuePair<string, string>> {
                new KeyValuePair<string, string>(host, "Wi-Fi"),
                new KeyValuePair<string, string>("10.4.5.6", "Ethernet")
            };
            var direct = type.GetMethod("SelectNetwork", Members).Invoke(window, new object[] { choices, 0 });
            if (promptError != null) throw promptError;
            Expect(direct != null && (string)settingsType.GetMethod("ParticipantUrl", Members).Invoke(direct, null) ==
                "http://" + host + ":8080/", "Missing direct participant address.");
            var display = type.GetMethod("ShowParticipantAddress", Members);
            var copy = type.GetMethod("CopyAddress", Members);
            string copied = null;
            Action<string> capture = value => copied = value;
            display.Invoke(window, new[] { direct });
            copy.Invoke(window, new object[] { capture });
            Expect(copied == "http://" + host + ":8080/" &&
                ((Label)type.GetField("participantLabel", Members).GetValue(window)).Text.Contains("Wi-Fi"),
                "Copy must include only the participant address for the selected network.");
            display.Invoke(window, new object[] { null });
            copied = null;
            copy.Invoke(window, new object[] { capture });
            Expect(copied == null, "The participant address is still available after stopping the service.");
            using (var input = new MemoryStream())
            {
                settingsType.GetMethod("Send", Members).Invoke(direct, new object[] { input });
                var data = Encoding.UTF8.GetString(Convert.FromBase64String(Encoding.ASCII.GetString(input.ToArray())));
                var values = Json.Deserialize<Dictionary<string, object>>(data);
                Expect(values.Count == 3 && (string)values["transport"] == "http" && (string)values["address"] == host &&
                    (int)values["port"] == 8080, "The direct settings should contain only transport, IP and port.");
            }
        }
    }

    private static void CheckPrompt()
    {
        var dialog = Application.OpenForms.Cast<Form>().FirstOrDefault(d => d.Visible &&
            (!d.ControlBox || d.Name == "LocalNetwork" || d.Name == "AiSetup"));
        if (dialog == null) return;
        try
        {
            var panel = (FlowLayoutPanel)dialog.Controls[0];
            if (dialog.Name == "AiSetup")
            {
                var bin = Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA"), "OpenAI", "Codex", "bin");
                var buttons = panel.Controls.OfType<FlowLayoutPanel>().Single();
                var fallback = buttons.Controls.OfType<Button>().Single(b => b.Text == "Continue without AI");
                var heading = panel.Controls.OfType<Label>().First().Text;
                Expect(firstNetwork && !File.Exists(accessPath) && ++aiPrompts <= 5 &&
                    panel.Controls.Cast<Control>().All(c => panel.ClientRectangle.Contains(c.Bounds)) &&
                    buttons.Controls.Cast<Control>().All(c => buttons.ClientRectangle.Contains(c.Bounds)),
                    "AI setup should finish before first sign-in and fit in the window.");
                if (aiPrompts <= 2)
                {
                    Expect(heading == "Codex not found" && panel.Controls.OfType<LinkLabel>().Any(),
                        "Missing installation should offer setup or offline use.");
                    if (aiPrompts == 1)
                    {
                        dialog.Close();
                        return;
                    }
                    Directory.CreateDirectory(bin);
                    File.Copy(Assembly.GetExecutingAssembly().Location, Path.Combine(bin, "codex.exe"));
                    buttons.Controls.OfType<Button>().Single(b => b.Text == "Check again").PerformClick();
                }
                else if (aiPrompts <= 4)
                {
                    Expect(heading == "Connect ChatGPT" && !File.Exists(Path.Combine(bin, "signed-in")),
                        "Sign-in should require a separate choice.");
                    string choice = aiPrompts == 3 ? "Check again" : "Sign in with ChatGPT";
                    buttons.Controls.OfType<Button>().Single(b => b.Text == choice).PerformClick();
                }
                else
                {
                    Expect(heading == "AI helper not ready" && File.Exists(Path.Combine(bin, "signed-in")),
                        "An unsuccessful AI check must not start AI or repeat sign-in.");
                    fallback.PerformClick();
                }
                return;
            }
            if (dialog.Name == "LocalNetwork")
            {
                var fields = panel.Controls.OfType<TableLayoutPanel>().First();
                var details = panel.Controls.OfType<TableLayoutPanel>().Last();
                var encrypt = panel.Controls.OfType<CheckBox>().Single();
                var port = fields.Controls.OfType<NumericUpDown>().Single();
                var computer = fields.Controls.OfType<ComboBox>().Single();
                var preview = fields.Controls.OfType<TextBox>().Single();
                var start = panel.Controls.OfType<FlowLayoutPanel>().Single().Controls.OfType<Button>().First();
                Expect(start.Text == "Start on network" && !encrypt.Checked && !details.Visible && port.Value == 8080 &&
                    port.Minimum == 1024 && port.Maximum == 65535 && computer.DropDownStyle == ComboBoxStyle.DropDownList &&
                    preview.ReadOnly && start.Enabled == (computer.SelectedIndex >= 0) &&
                    (start.Enabled ? preview.Text.StartsWith("http://") && preview.Text.EndsWith(":8080/") : preview.TextLength == 0),
                    "Network addresses must come from the detected adapters, not typed input.");
                if (checkedNetwork && !firstNetwork)
                {
                    Expect(computer.Text == "Wi-Fi" && preview.Text == "http://192.168.1.4:8080/", "Missing suggested network.");
                    computer.SelectedIndex = -1;
                    Expect(!start.Enabled && preview.TextLength == 0, "A network must be selected before starting.");
                    computer.SelectedIndex = 1;
                    port.Value = 8181;
                    Expect(preview.Text == "http://10.4.5.6:8181/", "Changing adapter or port left a stale address.");
                    computer.SelectedIndex = 0;
                }
                Expect(fields.Controls.Cast<Control>().All(c => fields.ClientRectangle.Contains(c.Bounds)) &&
                    panel.Controls.Cast<Control>().Where(c => c.Visible).All(c => panel.ClientRectangle.Contains(c.Bounds)),
                    "A network field is clipped.");
                encrypt.Checked = true;
                var secretField = details.Controls.OfType<TextBox>().Single(t => t.UseSystemPasswordChar);
                Expect(details.Visible && secretField.TextLength == 0 && port.Value == 8443 && !start.Enabled,
                    "HTTPS must require a certificate.");
                if (computer.SelectedIndex >= 0)
                {
                    details.Controls.OfType<TextBox>().Single(t => !t.UseSystemPasswordChar).Text = "exercise.office.example";
                    Expect(preview.Text == "https://exercise.office.example:8443/", "HTTPS preview did not follow the name.");
                }
                Expect(details.Controls.Cast<Control>().All(c => details.ClientRectangle.Contains(c.Bounds)) &&
                    panel.Controls.Cast<Control>().All(c => panel.ClientRectangle.Contains(c.Bounds)), "A certificate field is clipped.");
                secretField.Text = "test input";
                if (checkedNetwork && !firstNetwork)
                {
                    encrypt.Checked = false;
                    Expect(!details.Visible && secretField.TextLength == 0 && port.Value == 8080 && start.Enabled,
                        "Direct access retained certificate data or required a certificate.");
                    start.PerformClick();
                    return;
                }
                checkedNetwork = true;
                dialog.CancelButton.PerformClick();
                return;
            }
            var secret = panel.Controls.OfType<TextBox>().Single();
            var show = panel.Controls.OfType<Button>().Single(b => b.Text == "Show code");
            var next = panel.Controls.OfType<Button>().Single(b => b.Text == "Open exercise");
            var saved = panel.Controls.OfType<CheckBox>().Single();
            var access = Json.Deserialize<Dictionary<string, string>>(File.ReadAllText(accessPath));
            Expect(++prompts == 1 && secret.UseSystemPasswordChar && secret.ReadOnly &&
                !next.Enabled && !saved.Checked, "First use must protect the code and require confirmation.");
            code = secret.Text;
            Expect(code.Length == 48 && code == access["facilitator"], "The displayed code does not match the new account.");
            show.PerformClick();
            Expect(!secret.UseSystemPasswordChar, "Show code failed.");
            show.PerformClick();
            Expect(secret.UseSystemPasswordChar, "Hide code failed.");
            saved.Checked = true;
            Expect(next.Enabled, "Confirmation did not allow sign-in.");
            Expect(panel.Controls.Cast<Control>().All(c => panel.ClientRectangle.Contains(c.Bounds)), "A control is clipped.");
            next.PerformClick();
        }
        catch (Exception error) { promptError = error; dialog.DialogResult = DialogResult.Cancel; }
    }

    private static void Start(Type type, Form window, object settings)
    {
        var task = (Task)type.GetMethod("StartService", Members).Invoke(window, new object[] { false, settings });
        while (!task.IsCompleted) { Application.DoEvents(); Thread.Sleep(15); }
        if (promptError != null) throw promptError;
        Expect(!task.IsFaulted && prompts == 1, "First sign-in must appear exactly once.");
    }

    private static void Open(Type type, bool available = true, bool testRecovery = false)
    {
        Uri link = null;
        Action<string> capture = url => link = new Uri(url);
        using (var window = (Form)Activator.CreateInstance(type, Members, null, new object[] { capture }, null))
        {
            var handle = window.Handle;
            var open = (Button)type.GetField("open", Members).GetValue(window);
            var local = (Button)type.GetField("local", Members).GetValue(window);
            var network = (Button)type.GetField("network", Members).GetValue(window);
            var participant = (TextBox)type.GetField("participantAddress", Members).GetValue(window);
            var status = (Label)type.GetField("status", Members).GetValue(window);
            Process child = null;
            try
            {
                if (testRecovery)
                {
                    // An invalid configuration must not silently open another mode.
                    var invalid = new { address = "127.0.0.1", name = "", port = 8443,
                        pfxPath = Path.Combine(Path.GetTempPath(), "not-a-certificate.pfx"), passphrase = "sample input" };
                    var settings = Json.Deserialize(Json.Serialize(invalid), type.GetNestedType("NetworkSettings", BindingFlags.NonPublic));
                    Start(type, window, settings);
                    Expect(!open.Enabled && link == null && local.Enabled && network.Enabled && participant.Text == "" &&
                        status.Text.StartsWith("Local network access did not start.") && !status.Text.Contains(invalid.passphrase) &&
                        !status.Text.Contains(invalid.pfxPath) && type.GetField("server", Members).GetValue(window) == null,
                        "Network setup must fail privately with a local restart available.");
                }
                Start(type, window, null);
                if (!available)
                {
                    Expect(!open.Enabled && link == null && status.Text.StartsWith("Could not open") && !File.Exists(accessPath),
                        "Missing access file should stop sign-in without replacing the account.");
                    return;
                }
                Expect(open.Enabled && network.Enabled && participant.Text == "" && status.Text.Contains("AI is off.") && link != null && link.Host == "127.0.0.1" &&
                    link.Scheme == "http" && link.PathAndQuery == "/?guided=1", "Expected the local guided page with AI off.");
                child = Process.GetProcessById(((Process)type.GetField("server", Members).GetValue(window)).Id);
                Expect(child.Handle != IntPtr.Zero, "The local server is not available.");
                var request = (HttpWebRequest)WebRequest.Create(new Uri(link, "/api/session"));
                request.AllowAutoRedirect = false;
                request.Proxy = null;
                request.Method = "POST";
                request.Headers.Add("Origin", link.GetLeftPart(UriPartial.Authority));
                request.ContentType = "application/json";
                using (var writer = new StreamWriter(request.GetRequestStream()))
                    writer.Write(Json.Serialize(new { username = "facilitator", accessCode = code }));
                using (var response = (HttpWebResponse)request.GetResponse())
                    Expect(response.StatusCode == HttpStatusCode.OK, "Facilitator sign-in failed.");
            }
            finally
            {
                type.GetMethod("StopService", Members).Invoke(window, null);
                if (child != null) using (child)
                    Expect(child.WaitForExit(5000) && child.ExitCode == 0, "The launcher did not stop the local server normally.");
            }
        }
    }
}
