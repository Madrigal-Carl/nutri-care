# Opens the generated .docx in Word, refreshes the table of contents and page numbers,
# saves it, and exports Group#_AdvancedDatabaseSystem_Documentation.pdf next to it.
# Run after build.cjs:  powershell -ExecutionPolicy Bypass -File docs/nutricare/documentation/finish.ps1
$ErrorActionPreference = 'Stop'
$docx = Join-Path $PSScriptRoot 'Group#_AdvancedDatabaseSystem_Documentation.docx'
$pdf = [System.IO.Path]::ChangeExtension($docx, '.pdf')

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
    $doc = $word.Documents.Open($docx)
    $doc.Fields.Update() | Out-Null
    foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
    $doc.Save()
    $doc.ExportAsFixedFormat($pdf, 17)  # 17 = wdExportFormatPDF
    $doc.Close($false)
    Write-Output "Wrote $pdf"
}
finally {
    $word.Quit()
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
}
