@echo off
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Get-Process -Name 'BA-Lobby','ba-lobby' -ErrorAction SilentlyContinue | Stop-Process -Force; " ^
  "Add-Type 'using System; using System.Runtime.InteropServices; public class R { [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L,T,R,B; } [DllImport(\"user32.dll\")] public static extern bool SetProcessDPIAware(); [DllImport(\"user32.dll\", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string n); [DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr h, int cmd); [DllImport(\"user32.dll\")] public static extern bool GetWindowRect(IntPtr h, out RECT r); [DllImport(\"user32.dll\")] public static extern int GetSystemMetrics(int i); [DllImport(\"user32.dll\")] public static extern bool SystemParametersInfo(uint a, uint p, ref RECT r, uint f); }'; " ^
  "[void][R]::SetProcessDPIAware(); " ^
  "$t = [R]::FindWindow('Shell_TrayWnd', $null); $s = [R]::FindWindow('Shell_SecondaryTrayWnd', $null); " ^
  "if ($t -ne [IntPtr]::Zero) { [void][R]::ShowWindow($t, 5) }; if ($s -ne [IntPtr]::Zero) { [void][R]::ShowWindow($s, 5) }; " ^
  "$sw = [R]::GetSystemMetrics(0); $sh = [R]::GetSystemMetrics(1); $rc = New-Object R+RECT; [void][R]::GetWindowRect($t, [ref]$rc); " ^
  "$wa = New-Object R+RECT; $wa.L=0; $wa.T=0; $wa.R=$sw; $wa.B=if ($rc.T -gt ($sh-200) -and $rc.T -lt $sh) { $rc.T } else { $sh - 48 }; " ^
  "[void][R]::SystemParametersInfo(0x002F, 0, [ref]$wa, 2); Write-Host 'Taskbar Windows 11 berhasil dipulihkan!' -ForegroundColor Green"
pause
