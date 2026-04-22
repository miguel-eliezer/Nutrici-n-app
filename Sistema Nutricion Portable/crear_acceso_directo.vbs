Set oWS = WScript.CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
sDesktopPath = oWS.SpecialFolders("Desktop")

Set oShortcut = oWS.CreateShortcut(sDesktopPath & "\Sistema de Nutrición.lnk")
oShortcut.TargetPath = scriptDir & "\iniciar_app.vbs"
oShortcut.WorkingDirectory = scriptDir
oShortcut.Description = "Sistema de Nutrición - Gestión de Pacientes"
oShortcut.IconLocation = "shell32.dll,136"
oShortcut.Save

MsgBox "Acceso directo 'Sistema de Nutrición' creado en el escritorio.", 64, "Instalación Completada"

Set oWS = Nothing
Set fso = Nothing
