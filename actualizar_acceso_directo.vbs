Set oWS = WScript.CreateObject("WScript.Shell")
sDesktopPath = oWS.SpecialFolders("Desktop")
Set oShortcut = oWS.CreateShortcut(sDesktopPath & "\Sistema de Nutrición.lnk")
oShortcut.TargetPath = "c:\xampp2\htdocs\Protecto nuticionista\iniciar_app_invisible.vbs"
oShortcut.WorkingDirectory = "c:\xampp2\htdocs\Protecto nuticionista"
oShortcut.Description = "Sistema de Nutrición - Gestión de Pacientes"
oShortcut.IconLocation = "shell32.dll,136"
oShortcut.Save
