# overnight.ps1 - Runs Tech Debt Night Crew every 15 minutes for 6+ hours
$logFile = "runs\night-shift-6h.log"
New-Item -ItemType Directory -Force -Path "runs" | Out-Null

$startTime = Get-Date
$endTime = $startTime.AddHours(6).AddMinutes(10) # 10-min buffer past 6 hours
$pass = 1

"=== NIGHT SHIFT STARTED: $($startTime.ToString('yyyy-MM-dd HH:mm:ss')) ===" | Tee-Object -FilePath $logFile -Append

while ((Get-Date) -lt $endTime) {
    $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    "`n[$ts] --- Pass #$pass started ---" | Tee-Object -FilePath $logFile -Append

    # Run the full Scan -> Fix -> Report pipeline
    node index.js all 2>&1 | Tee-Object -FilePath $logFile -Append

    $doneTs = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    "[$doneTs] --- Pass #$pass finished ---" | Tee-Object -FilePath $logFile -Append

    $pass++
    if ((Get-Date) -lt $endTime) {
        Start-Sleep -Seconds 900 # Wait 15 minutes
    }
}

"=== NIGHT SHIFT COMPLETED: $((Get-Date).ToString('yyyy-MM-dd HH:mm:ss')) ===" | Tee-Object -FilePath $logFile -Append
