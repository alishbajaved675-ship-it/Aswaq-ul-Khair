Set shell = CreateObject("WScript.Shell")
Set fileSystem = CreateObject("Scripting.FileSystemObject")
configPath = fileSystem.BuildPath(fileSystem.GetParentFolderName(WScript.ScriptFullName), "my.ini")
shell.Run """C:\MySQL\mysql-8.4.7-winx64\bin\mysqld.exe"" --defaults-file=""" & configPath & """", 0, False
