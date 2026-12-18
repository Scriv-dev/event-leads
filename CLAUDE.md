# Notes for Claude

## Working on the user's laptop

- When doing anything on the laptop (installs, downloads, starting the app), do it in a window the user can see, for example by opening a visible PowerShell window with `Start-Process powershell -ArgumentList '-NoExit','-Command',...`. Don't run things hidden in the background.
- Before each step, explain in plain words what's about to happen, and warn about any Windows permission popup they'll need to click Yes on.
