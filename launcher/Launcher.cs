using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

// The launcher owns one local server. It never receives an exercise or an AI credential.
internal sealed class Launcher : Form
{
    private const string Title = "TTX Platform";
    private const string ChooseCertificate = "Choose .pfx or .p12 file";
    private static readonly Color Accent = Color.FromArgb(8, 105, 91);
    private readonly Label status = new Label { AutoSize = true, MaximumSize = new Size(460, 0) };
    private readonly CheckBox assistance = new CheckBox {
        Text = "AI assistance with ChatGPT", Checked = true, AutoSize = true,
        Margin = new Padding(3, 8, 3, 12)
    };
    private readonly Button cancelSetup = MakeButton("Cancel setup");
    private readonly Button open = MakeButton("Open exercise");
    private readonly Button ai = MakeButton("Use ChatGPT");
    private readonly Button network = MakeButton("Local network");
    private readonly Button local = MakeButton("This computer only");
    private readonly FlowLayoutPanel running = new FlowLayoutPanel { AutoSize = true, WrapContents = false };
    private readonly Label participantLabel = new Label {
        Text = "Participant address", AutoSize = true, MaximumSize = new Size(450, 0), UseMnemonic = false
    };
    private readonly FlowLayoutPanel participantLink = new FlowLayoutPanel {
        AutoSize = true, WrapContents = false, Visible = false
    };
    private readonly TextBox participantAddress = new TextBox {
        ReadOnly = true, Width = 300, AccessibleName = "Participant address", Anchor = AnchorStyles.Left
    };
    private readonly Button copyAddress = MakeButton("Copy address");
    private readonly Action<string> openLink;
    private Process server;
    private string address;
    private NetworkSettings directNetwork;
    private bool connected;
    private bool busy;

    [STAThread]
    private static int Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool first;
        using (var instance = new Mutex(true, @"Local\TTXPlatform-" + WindowsIdentity.GetCurrent().User.Value, out first))
        {
            if (!first)
            {
                MessageBox.Show("TTX Platform is already open. Return to its window.", Title);
                return 1;
            }
            using (var window = new Launcher(url => Process.Start(new ProcessStartInfo(url) { UseShellExecute = true })))
                Application.Run(window);
            return 0;
        }
    }

    private static Button MakeButton(string text)
    {
        return new Button { Text = text, AutoSize = true, Padding = new Padding(10, 5, 10, 5) };
    }

    private static FlowLayoutPanel Panel(Form window, string heading)
    {
        window.Text = Title;
        window.Font = new Font("Segoe UI", 10);
        window.BackColor = Color.White;
        window.ForeColor = Color.FromArgb(24, 46, 55);
        window.AutoScaleMode = AutoScaleMode.Dpi;
        window.StartPosition = FormStartPosition.CenterScreen;
        window.FormBorderStyle = FormBorderStyle.FixedDialog;
        window.MaximizeBox = false;
        window.AutoSize = true;
        window.AutoSizeMode = AutoSizeMode.GrowAndShrink;
        var panel = new FlowLayoutPanel {
            AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink,
            FlowDirection = FlowDirection.TopDown, WrapContents = false, Padding = new Padding(20)
        };
        panel.Controls.Add(new Label {
            Text = heading, Font = new Font("Segoe UI", 15, FontStyle.Bold), AutoSize = true,
            Margin = new Padding(3, 0, 3, 12)
        });
        window.Controls.Add(panel);
        return panel;
    }

    private Launcher(Action<string> openLink)
    {
        this.openLink = openLink;
        var content = Panel(this, "TTX Platform");
        status.MinimumSize = new Size(440, 55);
        content.Controls.Add(status);
        content.Controls.Add(assistance);
        participantLabel.Visible = false;
        content.Controls.Add(participantLabel);
        copyAddress.MinimumSize = new Size(145, 0);
        copyAddress.Click += delegate { CopyAddress(Clipboard.SetText); };
        copyAddress.Leave += delegate { copyAddress.Text = "Copy address"; };
        participantLink.Controls.AddRange(new Control[] { participantAddress, copyAddress });
        content.Controls.Add(participantLink);
        open.BackColor = Accent;
        open.ForeColor = Color.White;
        open.Click += delegate { OpenBrowser(); };
        ai.Click += async delegate {
            var warning = "Restarting signs everyone out. Save your work first.";
            if (directNetwork != null)
                warning += "\n\nThe participant address stays the same. Issue new passes after the restart.";
            else if (participantAddress.Text.Length > 0)
                warning += "\n\nThis also stops local network access. Restart on this computer only, then choose Local network again to reconnect participants.";
            if (!connected) warning += "\n\nUse only an approved ChatGPT account and fictional material. Windows will check the AI helper. You must review each request before it leaves this computer.";
            if (MessageBox.Show(this, warning + "\n\n" + (connected ? "Restart without AI?" : "Restart with ChatGPT?"),
                Title, MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) == DialogResult.Yes)
                await StartService(!connected, directNetwork);
        };
        running.Controls.AddRange(new Control[] { open, ai });
        content.Controls.Add(running);
        local.Click += async delegate {
            if (server == null)
            {
                await StartService(assistance.Checked);
                return;
            }
            var warning = "This stops participant network access and signs everyone out. Save your work first.";
            if (connected) warning += "\n\nChatGPT stays on. You can turn it off separately.";
            if (MessageBox.Show(this, warning + "\n\nRestart on this computer only?",
                Title, MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) == DialogResult.Yes)
                await StartService(connected);
        };
        network.Click += async delegate {
            var settings = ChooseNetwork();
            if (settings != null) await StartService(server == null ? assistance.Checked : connected, settings);
        };
        var hosting = new FlowLayoutPanel { AutoSize = true, WrapContents = false };
        hosting.Controls.AddRange(new Control[] { network, local });
        content.Controls.Add(hosting);
        cancelSetup.Click += delegate {
            cancelSetup.Enabled = false;
            StopService();
        };
        content.Controls.Add(cancelSetup);
        ShowSetup("Choose Local network for a team on separate laptops.\nUse fictional material only. AI needs Codex and an approved ChatGPT account. You review each request before sending it.");
        FormClosing += delegate(object sender, FormClosingEventArgs args) {
            if (args.CloseReason == CloseReason.UserClosing && address != null &&
                MessageBox.Show(this, "Closing signs everyone out. Unsent changes may be lost. Close now?", Title,
                    MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) != DialogResult.Yes)
            {
                args.Cancel = true;
                return;
            }
            StopService();
        };
    }

    private void ShowSetup(string message)
    {
        status.Text = message;
        running.Visible = cancelSetup.Visible = false;
        open.Enabled = ai.Enabled = false;
        assistance.Visible = local.Visible = network.Visible = true;
        local.Enabled = network.Enabled = true;
        network.Text = "Local network";
        network.BackColor = Accent;
        network.ForeColor = Color.White;
    }

    private void OpenBrowser()
    {
        if (address == null || server == null || server.HasExited) return;
        try { openLink(address); }
        catch { status.Text = "Open this address on this computer: " + address; }
    }

    private void CopyAddress(Action<string> copy)
    {
        if (participantAddress.TextLength == 0) return;
        try
        {
            copy(participantAddress.Text);
            copyAddress.Text = "Copied";
        }
        catch (ExternalException)
        {
            participantAddress.Focus();
            participantAddress.SelectAll();
            copyAddress.Text = "Copy manually";
        }
    }

    private void ShowParticipantAddress(NetworkSettings settings)
    {
        participantLabel.Text = "Participant address" +
            (settings == null || String.IsNullOrEmpty(settings.adapter) ? "" : " (" + settings.adapter + ")");
        participantAddress.Text = settings == null ? "" : settings.ParticipantUrl();
        copyAddress.Text = "Copy address";
        participantLabel.Visible = participantLink.Visible = settings != null;
    }

    // One message over the existing private pipe. Do not put the certificate
    // path or password in process arguments, the environment or saved settings.
    private sealed class NetworkSettings
    {
        public string address, name, pfxPath, passphrase, transport, adapter;
        public int port;

        internal string ParticipantUrl()
        {
            if (transport == "http")
                return "http://" + address + ":" + port.ToString(CultureInfo.InvariantCulture) + "/";
            return "https://" + (name.Length == 0 ? address : name) + ":" +
                port.ToString(CultureInfo.InvariantCulture) + "/";
        }

        internal void Send(Stream input)
        {
            byte[] data = null, line = null;
            try
            {
                object settings = transport == "http"
                    ? (object)new { transport, address, port }
                    : new { address, port, name, pfxPath, passphrase };
                data = Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(settings));
                line = Encoding.ASCII.GetBytes(Convert.ToBase64String(data) + "\n");
                input.Write(line, 0, line.Length);
                input.Flush();
            }
            finally
            {
                if (data != null) Array.Clear(data, 0, data.Length);
                if (line != null) Array.Clear(line, 0, line.Length);
                pfxPath = passphrase = null;
            }
        }
    }

    private static bool IsPrivateAddress(IPAddress ip)
    {
        var bytes = ip.GetAddressBytes();
        return bytes.Length == 4 && (bytes[0] == 10 ||
            (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) ||
            (bytes[0] == 192 && bytes[1] == 168));
    }

    private static bool ValidName(string name, string ip)
    {
        if (name.Length == 0 || name == ip) return true;
        if (name.Length > 253 || name.EndsWith(".localhost", StringComparison.Ordinal)) return false;
        var labels = name.Split('.');
        if (labels.Length < 2 || !Regex.IsMatch(labels[labels.Length - 1], "^[a-z]")) return false;
        foreach (var part in labels)
            if (!Regex.IsMatch(part, @"\A[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\z")) return false;
        return true;
    }

    private static bool LocalCertificate(string path)
    {
        if (!Regex.IsMatch(path, @"\A[A-Za-z]:[\\/]") ||
            !Regex.IsMatch(path, @"\.(pfx|p12)\z", RegexOptions.IgnoreCase)) return false;
        try
        {
            var file = new FileInfo(path);
            return new DriveInfo(file.Directory.Root.FullName).DriveType == DriveType.Fixed &&
                file.Exists && (file.Attributes & FileAttributes.ReparsePoint) == 0 &&
                file.Length > 0 && file.Length <= 1024 * 1024;
        }
        catch (IOException) { return false; }
        catch (UnauthorizedAccessException) { return false; }
        catch (ArgumentException) { return false; }
        catch (NotSupportedException) { return false; }
    }

    private static void AddField(TableLayoutPanel fields, string label, Control control)
    {
        control.AccessibleName = label;
        control.Anchor = AnchorStyles.Left;
        fields.Controls.Add(new Label { AutoSize = true, Text = label, Anchor = AnchorStyles.Left });
        fields.Controls.Add(control);
    }

    private NetworkSettings ChooseNetwork()
    {
        var choices = new List<KeyValuePair<string, string>>();
        var suggested = -1;
        try
        {
            foreach (var adapter in NetworkInterface.GetAllNetworkInterfaces())
            {
                if (adapter.OperationalStatus != OperationalStatus.Up ||
                    adapter.NetworkInterfaceType == NetworkInterfaceType.Loopback) continue;
                var properties = adapter.GetIPProperties();
                bool gateway = false;
                foreach (var route in properties.GatewayAddresses)
                    if (IsPrivateAddress(route.Address)) gateway = true;
                foreach (var item in properties.UnicastAddresses)
                {
                    if (!IsPrivateAddress(item.Address)) continue;
                    if (gateway) suggested = suggested == -1 ? choices.Count : -2;
                    choices.Add(new KeyValuePair<string, string>(item.Address.ToString(), adapter.Name));
                }
            }
        }
        catch (NetworkInformationException) { }
        catch (UnauthorizedAccessException) { }
        return SelectNetwork(choices, choices.Count == 1 ? 0 : Math.Max(-1, suggested));
    }

    private NetworkSettings SelectNetwork(List<KeyValuePair<string, string>> choices, int suggested)
    {
        using (var dialog = new Form { Name = "LocalNetwork" })
        {
            var panel = Panel(dialog, "Local network");
            panel.Controls.Add(new Label {
                AutoSize = true, MaximumSize = new Size(460, 0),
                Text = "Participants open the address on their own laptops. Choose the network everyone is using."
            });
            var fields = new TableLayoutPanel {
                AutoSize = true, ColumnCount = 2, Margin = new Padding(0, 10, 0, 10)
            };
            var computer = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Width = 290 };
            foreach (var choice in choices)
                computer.Items.Add(choices.FindAll(item => item.Value == choice.Value).Count > 1
                    ? choice.Value + "   " + choice.Key : choice.Value);
            if (directNetwork != null)
            {
                int current = choices.FindIndex(item => item.Key == directNetwork.address);
                if (current >= 0) suggested = current;
            }
            computer.SelectedIndex = suggested;
            AddField(fields, "Network adapter", computer);
            var port = new NumericUpDown { Minimum = 1024, Maximum = 65535, Value = 8080, Width = 105 };
            AddField(fields, "Port", port);
            var preview = new TextBox { ReadOnly = true, Width = 290 };
            AddField(fields, "Participant address", preview);
            panel.Controls.Add(fields);
            var encrypt = new CheckBox { Text = "Use HTTPS", AutoSize = true,
                Checked = participantAddress.Text.StartsWith("https://", StringComparison.Ordinal) };
            panel.Controls.Add(encrypt);
            var details = new TableLayoutPanel { AutoSize = true, ColumnCount = 2 };
            var name = new TextBox { Width = 290, MaxLength = 254 };
            AddField(details, "Name on certificate", name);
            var choose = MakeButton(ChooseCertificate);
            choose.Enabled = choices.Count > 0;
            choose.AutoSize = false;
            choose.Size = new Size(290, 40);
            choose.AutoEllipsis = true;
            choose.UseMnemonic = false;
            AddField(details, "Server certificate", choose);
            var password = new TextBox { Width = 290, UseSystemPasswordChar = true, MaxLength = 513 };
            AddField(details, "Password (optional)", password);
            panel.Controls.Add(details);
            var hint = new Label { AutoSize = true, MaximumSize = new Size(460, 0) };
            panel.Controls.Add(hint);
            var note = new Label { AutoSize = true, MaximumSize = new Size(460, 0), ForeColor = Color.Firebrick };
            if (choices.Count == 0)
                note.Text = "No private address found. Connect to the local network and try again.";
            panel.Controls.Add(note);
            panel.Controls.Add(new Label {
                Text = "Restarting signs everyone out. Save your work first.", Visible = server != null,
                AutoSize = true, MaximumSize = new Size(460, 0)
            });
            var actions = new FlowLayoutPanel { WrapContents = false, AutoSize = true };
            var start = MakeButton(server == null ? "Start on network" : "Restart on network");
            var cancel = MakeButton("Cancel");
            cancel.DialogResult = DialogResult.Cancel;
            dialog.CancelButton = cancel;
            actions.Controls.AddRange(new Control[] { start, cancel });
            panel.Controls.Add(actions);
            string path = null;
            Func<NetworkSettings> selection = delegate {
                if (computer.SelectedIndex < 0) return null;
                var choice = choices[computer.SelectedIndex];
                return new NetworkSettings {
                    adapter = choice.Value, address = choice.Key, port = (int)port.Value,
                    transport = encrypt.Checked ? "https" : "http",
                    name = encrypt.Checked ? name.Text.Trim().ToLowerInvariant() : ""
                };
            };
            Action refresh = delegate {
                var settings = selection();
                preview.Text = settings != null && ValidName(settings.name, settings.address)
                    ? settings.ParticipantUrl() : "";
                start.Enabled = settings != null && (!encrypt.Checked || path != null);
                start.ForeColor = start.Enabled ? Color.White : SystemColors.ControlText;
                start.BackColor = start.Enabled ? Accent : SystemColors.Control;
            };
            Action showMode = delegate {
                details.Visible = encrypt.Checked;
                port.Value = encrypt.Checked ? 8443 : directNetwork != null ? directNetwork.port : 8080;
                hint.Text = encrypt.Checked
                    ? "All laptops must trust the certificate. Leave the name blank if it covers the selected address."
                    : "HTTP is not encrypted. Use a trusted private network and fictional material only.";
                if (!encrypt.Checked)
                {
                    password.Clear();
                    password.ClearUndo();
                    name.Clear();
                    choose.Text = ChooseCertificate;
                    path = null;
                }
                if (choices.Count > 0) note.Text = "";
                refresh();
            };
            showMode();
            encrypt.CheckedChanged += delegate { showMode(); };
            computer.SelectedIndexChanged += delegate { refresh(); };
            port.ValueChanged += delegate { refresh(); };
            name.TextChanged += delegate { refresh(); };
            choose.Click += delegate {
                using (var picker = new OpenFileDialog {
                    Title = "Choose a server certificate", Filter = "Server certificate (*.pfx;*.p12)|*.pfx;*.p12",
                    CheckFileExists = true, RestoreDirectory = true
                })
                {
                    if (picker.ShowDialog(dialog) != DialogResult.OK) return;
                    password.Clear();
                    password.ClearUndo();
                    if (!LocalCertificate(picker.FileName))
                    {
                        path = null;
                        choose.Text = ChooseCertificate;
                        refresh();
                        note.Text = "Choose a .pfx or .p12 file on this computer, up to 1 MB.";
                        return;
                    }
                    path = picker.FileName;
                    choose.Text = Path.GetFileName(path);
                    note.Text = "";
                    refresh();
                }
            };
            start.Click += delegate {
                if (!encrypt.Checked)
                {
                    dialog.DialogResult = DialogResult.OK;
                    return;
                }
                name.Text = name.Text.Trim().ToLowerInvariant();
                if (!ValidName(name.Text, choices[computer.SelectedIndex].Key))
                {
                    note.Text = "Enter the full name on the certificate without a port or path, or leave it blank for the selected address.";
                    name.Focus();
                    return;
                }
                if (password.TextLength > 512 || Regex.IsMatch(password.Text, @"\p{Cc}"))
                {
                    note.Text = "Use a certificate password of up to 512 characters without control characters.";
                    password.Focus();
                    return;
                }
                dialog.DialogResult = DialogResult.OK;
            };
            try
            {
                if (dialog.ShowDialog(this) != DialogResult.OK) return null;
                var settings = selection();
                settings.pfxPath = path;
                settings.passphrase = password.Text;
                return settings;
            }
            finally
            {
                password.Clear();
                password.ClearUndo();
            }
        }
    }

    private void StopService()
    {
        address = null;
        directNetwork = null;
        ShowParticipantAddress(null);
        var child = server;
        server = null;
        if (child == null) return;
        using (child)
        {
            try
            {
                try { child.StandardInput.Close(); }
                catch (IOException) { }
                // Only this child, never an existing application at the same address.
                if (!child.WaitForExit(10000)) child.Kill();
            }
            catch (InvalidOperationException) { }
        }
    }

    private static string NetworkError(string message)
    {
        switch (message)
        {
            case "TTX_LAN_ERROR certificate":
                return "Check the certificate, name, password and expiry. This computer and participants' devices must trust the certificate.";
            case "TTX_LAN_ERROR port":
                return "Check the selected address and try another port.";
            case "TTX_LAN_ERROR settings":
                return "Check the selected network address and port.";
            default:
                return "Check the network settings or choose This computer only.";
        }
    }

    private static Match Ready(string message, string participantUrl)
    {
        var match = Regex.Match(message, @"\ATTX_READY ([1-9][0-9]{0,4}) (offline|connected|unavailable)(?: (\S+))?\z");
        if (!match.Success || Int32.Parse(match.Groups[1].Value) > 65535 || match.Groups[3].Value != participantUrl)
            throw new InvalidOperationException();
        return match;
    }

    private string ChooseAi(string issue)
    {
        var signIn = issue == "signin";
        var missing = issue == "missing";
        using (var dialog = new Form { Name = "AiSetup" })
        {
            var panel = Panel(dialog, signIn ? "Connect ChatGPT" :
                missing ? "Codex not found" : "AI helper not ready");
            panel.Controls.Add(new Label {
                AutoSize = true, MaximumSize = new Size(460, 0),
                Text = signIn
                    ? "Codex could not confirm your ChatGPT sign-in. Sign in with an approved account in your browser. If you already signed in through Codex, choose Check again."
                    : missing
                        ? "AI assistance needs a supported Codex installation on this computer. Install it with your organisation's approval, then check again."
                        : "The AI helper did not pass its checks. Check your Codex installation or continue without AI."
            });
            if (missing)
            {
                var guide = new LinkLabel { AutoSize = true, Text = "Windows setup guide", Margin = new Padding(3, 7, 3, 5) };
                guide.LinkClicked += delegate {
                    const string url = "https://developers.openai.com/codex/app/windows/";
                    try { openLink(url); }
                    catch { guide.Text = url; }
                };
                panel.Controls.Add(guide);
            }
            panel.Controls.Add(new Label {
                AutoSize = true, MaximumSize = new Size(460, 0), Margin = new Padding(3, 10, 3, 8),
                Text = "This check sends no exercise material. You can still lead the exercise and write the report yourself."
            });
            var actions = new FlowLayoutPanel { AutoSize = true, WrapContents = false };
            var retry = MakeButton(signIn ? "Sign in with ChatGPT" : "Check again");
            retry.BackColor = Accent;
            retry.ForeColor = Color.White;
            retry.DialogResult = signIn ? DialogResult.OK : DialogResult.Retry;
            actions.Controls.Add(retry);
            if (signIn)
            {
                var recheck = MakeButton("Check again");
                recheck.DialogResult = DialogResult.Retry;
                actions.Controls.Add(recheck);
            }
            var without = MakeButton("Continue without AI");
            without.DialogResult = DialogResult.Ignore;
            actions.Controls.Add(without);
            panel.Controls.Add(actions);
            var result = dialog.ShowDialog(this);
            if (result == DialogResult.OK && signIn) return "signin";
            if (result == DialogResult.Retry) return "retry";
            return result == DialogResult.Ignore ? "offline" : null;
        }
    }

    private async Task StartService(bool useAi, NetworkSettings lan = null)
    {
        if (busy) return;
        busy = true;
        assistance.Visible = network.Visible = local.Visible = running.Visible = false;
        cancelSetup.Visible = cancelSetup.Enabled = true;
        status.Text = useAi ? "Checking Codex and your ChatGPT sign-in..." :
            lan == null ? "Opening your local exercise files..." : "Opening the participant address...";
        string message = "";
        bool firstUse = false;
        string access = null;
        try
        {
            StopService();
            string data = Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA"), Title, "Data");
            access = Path.Combine(data, "demo-access.json");
            firstUse = !File.Exists(access) && !File.Exists(Path.Combine(data, "ttx.sqlite"));
            string runtime = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "runtime");
            var info = new ProcessStartInfo {
                FileName = Path.Combine(runtime, "node.exe"),
                Arguments = "dist/server/desktop.js" + (useAi ? " --chatgpt --ask-ai" : "") + (lan == null ? "" : " --lan"),
                WorkingDirectory = runtime, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
            };
            info.EnvironmentVariables.Clear();
            foreach (string key in new[] { "LOCALAPPDATA", "USERPROFILE", "SYSTEMROOT", "WINDIR",
                "PATH", "TMP", "TEMP", "OneDrive", "OneDriveCommercial", "OneDriveConsumer" })
            {
                string value = Environment.GetEnvironmentVariable(key);
                if (!String.IsNullOrEmpty(value)) info.EnvironmentVariables[key] = value;
            }
            var child = Process.Start(info);
            server = child;
            child.BeginErrorReadLine();
            if (lan != null) lan.Send(child.StandardInput.BaseStream);
            int timeout = useAi ? 150000 : 30000;
            while (true)
            {
                var ready = child.StandardOutput.ReadLineAsync();
                if (await Task.WhenAny(ready, Task.Delay(timeout)) != ready) throw new TimeoutException();
                if (IsDisposed || child != server) return;
                message = (await ready) ?? "";
                var issue = Regex.Match(message, @"\ATTX_AI_WAIT (missing|signin|check)\z");
                if (!useAi || !issue.Success) break;
                var choice = ChooseAi(issue.Groups[1].Value);
                if (choice == null)
                {
                    StopService();
                    return;
                }
                useAi = choice != "offline";
                assistance.Checked = useAi;
                timeout = choice == "signin" ? 270000 : useAi ? 150000 : 30000;
                status.Text = choice == "signin" ? "Finish signing in to ChatGPT in your browser.\nCodex will check your account before opening the exercise." :
                    useAi ? "Checking Codex and your ChatGPT sign-in..." : "Opening the exercise without AI...";
                var reply = Encoding.ASCII.GetBytes(choice + "\n");
                child.StandardInput.BaseStream.Write(reply, 0, reply.Length);
                child.StandardInput.BaseStream.Flush();
            }
            var response = Ready(message, lan == null ? "" : lan.ParticipantUrl());
            if (child.HasExited || response.Groups[2].Value != (useAi ? "connected" : "offline"))
                throw new InvalidOperationException();
            address = "http://127.0.0.1:" + response.Groups[1].Value + "/?guided=1";
            connected = response.Groups[2].Value == "connected";
            assistance.Checked = connected;
            ai.Text = connected ? "Turn off AI" : "Use ChatGPT";
            status.Text = (lan == null ? "Open on this computer only. Keep this window open.\n" :
                "The facilitator stays on this computer. Keep this window open.\nAt Brief team, choose Create network passes.\n") +
                (connected
                    ? "AI assistance is on. Review each request before sending it."
                    : "AI is off. Use only fictional material.");
            directNetwork = lan != null && lan.transport == "http" ? lan : null;
            ShowParticipantAddress(lan);
            local.Visible = lan != null;
            running.Visible = network.Visible = true;
            cancelSetup.Visible = false;
            network.BackColor = SystemColors.Control;
            network.ForeColor = SystemColors.ControlText;
            network.Text = lan == null ? "Local network" : "Change local network";
            child.SynchronizingObject = this;
            child.Exited += delegate {
                if (server != child || IsDisposed) return;
                open.Enabled = ai.Enabled = network.Enabled = local.Enabled = false;
                ShowParticipantAddress(null);
                address = null;
                status.Text = "TTX Platform stopped. Close and reopen this window to continue with your saved exercises.";
            };
            child.EnableRaisingEvents = true;
            open.Enabled = ai.Enabled = network.Enabled = local.Enabled = true;
            if (firstUse)
            {
                firstUse = false;
                SaveCode(access, true);
            }
            OpenBrowser();
        }
        catch
        {
            StopService();
            if (!IsDisposed)
            {
                ShowSetup(lan == null
                    ? "Could not open TTX Platform. Extract the full ZIP, check local storage and reopen. See Start here.txt for recovery."
                    : "Local network access did not start. " + NetworkError(message));
            }
        }
        finally
        {
            if (lan != null) lan.pfxPath = lan.passphrase = null;
            if (server == null && !IsDisposed)
            {
                if (cancelSetup.Visible) ShowSetup("Setup cancelled. Choose how to open the exercise.");
                // A port or trust check can fail after the first account was created.
                if (firstUse && File.Exists(access))
                {
                    try { SaveCode(access, false); }
                    catch { status.Text = "Check the facilitator code file. See Start here.txt for recovery."; }
                }
            }
            busy = false;
        }
    }

    private void SaveCode(string path, bool opening)
    {
        var entries = new JavaScriptSerializer().Deserialize<Dictionary<string, string>>(File.ReadAllText(path));
        string code = entries["facilitator"];
        if (!Regex.IsMatch(code, "^[0-9a-f]{48}$")) throw new InvalidDataException();
        using (var dialog = new Form())
        {
            var panel = Panel(dialog, "Keep your facilitator code private");
            panel.Controls.Add(new Label { MaximumSize = new Size(460, 0), AutoSize = true,
                Text = "Save this code privately. You need it each time you sign in. It will not appear here again. Participants use their own passes." });
            var secret = new TextBox { Text = code, Width = 460, Font = new Font("Consolas", 10),
                UseSystemPasswordChar = true, ReadOnly = true, Margin = new Padding(3, 12, 3, 6) };
            var show = MakeButton("Show code");
            show.Click += delegate {
                secret.UseSystemPasswordChar = !secret.UseSystemPasswordChar;
                show.Text = secret.UseSystemPasswordChar ? "Show code" : "Hide code";
                if (!secret.UseSystemPasswordChar) { secret.Focus(); secret.SelectAll(); }
            };
            var saved = new CheckBox { Text = "I have saved my code privately.", AutoSize = true,
                Margin = new Padding(3, 14, 3, 10) };
            var next = MakeButton(opening ? "Open exercise" : "Back to setup");
            next.BackColor = Accent;
            next.ForeColor = Color.White;
            next.Enabled = false;
            next.DialogResult = DialogResult.OK;
            saved.CheckedChanged += delegate { next.Enabled = saved.Checked; };
            panel.Controls.AddRange(new Control[] { secret, show, saved, next });
            dialog.ControlBox = false;
            dialog.ShowDialog(this);
        }
    }
}
