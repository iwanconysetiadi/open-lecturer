!ifndef OPEN_LECTURER_INSTALLER_OBSERVABILITY_NSH
!define OPEN_LECTURER_INSTALLER_OBSERVABILITY_NSH

!define OPEN_LECTURER_APP_EXECUTABLE_FILENAME "Open Lecturer.exe"
!define OPEN_LECTURER_FALLBACK_LOG "open-lecturer-installer-${VERSION}-fallback-log.jsonl"

!pragma warning disable 6001
Var /GLOBAL OpenLecturerSessionId
Var /GLOBAL OpenLecturerIsUpdated
Var /GLOBAL OpenLecturerSessionLogResult
Var /GLOBAL OpenLecturerSessionLogPath

!macro OPEN_LECTURER_SESSION_HEADER
  !insertmacro OPEN_LECTURER_SLOG "event=header arch=${OPEN_LECTURER_TARGET_ARCH} updated=$OpenLecturerIsUpdated instDir=$INSTDIR version=${VERSION} log=$OpenLecturerSessionLogPath detail=customHeader"
!macroend

!macro OPEN_LECTURER_SLOG _MESSAGE
  Push $9
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$OpenLecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$session = '$OpenLecturerSessionId'; \
    if (-not $$session) { $$session = 'uninitialized' }; \
    $$message = '${_MESSAGE}'; \
    $$event = 'log'; \
    if ($$message -match '(^|\s)event=([^\s]+)') { $$event = $$Matches[2] } else { $$first = @($$message -split '\s+', 2)[0]; if ($$first -and $$first -notmatch '=') { $$event = $$first } }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = $$session; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$OpenLecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = $$event; message = $$message }; \
    $$json = $$payload | ConvertTo-Json -Compress -Depth 8; \
    Add-Content -LiteralPath $$log -Encoding UTF8 -Value $$json \
  }"`
  Pop $9
  Pop $9
!macroend

!macro OPEN_LECTURER_LOG_EVENT _MESSAGE
  Push $9
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$OpenLecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$session = '$OpenLecturerSessionId'; \
    if (-not $$session) { $$session = 'uninitialized' }; \
    $$message = '${_MESSAGE}'; \
    $$event = 'log'; \
    if ($$message -match '(^|\s)event=([^\s]+)') { $$event = $$Matches[2] } else { $$first = @($$message -split '\s+', 2)[0]; if ($$first -and $$first -notmatch '=') { $$event = $$first } }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = $$session; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$OpenLecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = $$event; message = $$message }; \
    $$json = $$payload | ConvertTo-Json -Compress -Depth 8; \
    Add-Content -LiteralPath $$log -Encoding UTF8 -Value $$json \
  }"`
  Pop $9
  Pop $9
!macroend

!macro OPEN_LECTURER_LOG_JSON_EVENT _EVENT _JSON_FIELDS
  Push $9
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$OpenLecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$session = '$OpenLecturerSessionId'; \
    if (-not $$session) { $$session = 'uninitialized' }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = $$session; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$OpenLecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = '${_EVENT}' }; \
    ${_JSON_FIELDS}; \
    $$json = $$payload | ConvertTo-Json -Compress -Depth 8; \
    Add-Content -LiteralPath $$log -Encoding UTF8 -Value $$json \
  }"`
  Pop $9
  Pop $9
!macroend

!macro OPEN_LECTURER_SESSION_BEGIN
  ${GetParameters} $R9
  ClearErrors
  ${GetOptions} $R9 "--installer-log=" $R8
  ${IfNot} ${Errors}
    StrCpy $OpenLecturerSessionLogPath $R8
  ${EndIf}
  ClearErrors
  ${GetOptions} $R9 "--installer-session=" $R8
  ${IfNot} ${Errors}
    StrCpy $OpenLecturerSessionId $R8
  ${EndIf}

  ${If} $OpenLecturerSessionLogPath == ""
    nsExec::ExecToStack `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "$$id = '$OpenLecturerSessionId'; if (-not $$id) { $$id = [guid]::NewGuid().ToString('N').Substring(0,12) }; $$stamp = Get-Date -Format 'yyyyMMdd'; $$name = 'open-lecturer-installer-${VERSION}-' + $$stamp + '-log.jsonl'; $$log = Join-Path $$env:TEMP $$name; [Console]::Out.Write($$id + '|' + $$log)"`
    Pop $OpenLecturerSessionLogResult
    Pop $OpenLecturerSessionLogResult
    StrCpy $OpenLecturerSessionId $OpenLecturerSessionLogResult 12
    StrCpy $OpenLecturerSessionLogPath $OpenLecturerSessionLogResult 1024 13
  ${ElseIf} $OpenLecturerSessionId == ""
    nsExec::ExecToStack `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "[Console]::Out.Write([guid]::NewGuid().ToString('N').Substring(0,12))"`
    Pop $OpenLecturerSessionLogResult
    Pop $OpenLecturerSessionLogResult
    StrCpy $OpenLecturerSessionId $OpenLecturerSessionLogResult
  ${EndIf}

  ClearErrors
  ${GetOptions} $R9 "--updated" $R8
  StrCpy $OpenLecturerIsUpdated "0"
  ${IfNot} ${Errors}
    StrCpy $OpenLecturerIsUpdated "1"
  ${EndIf}

  !insertmacro OPEN_LECTURER_SLOG "event=session-begin detail=preInit"
!macroend

!macro OPEN_LECTURER_LOG_EXTRACT_RESULT _METHOD
  ${IfNot} ${FileExists} "$INSTDIR\Open Lecturer.exe"
    !insertmacro OPEN_LECTURER_FAIL_UX \
      "${OPEN_LECTURER_E_EXTRACT_FAILED}" \
      "event=extract result=fail method=${_METHOD} missing=Open Lecturer.exe" \
      "${OPEN_LECTURER_MSG_EXTRACT_FAILED_ZH}" \
      "${OPEN_LECTURER_MSG_EXTRACT_FAILED_EN}" \
      "${OPEN_LECTURER_MSG_EXTRACT_FAILED_ACTION_ZH}" \
      "${OPEN_LECTURER_MSG_EXTRACT_FAILED_ACTION_EN}" \
      "extract result=fail method=${_METHOD} missing=Open Lecturer.exe instDir=$INSTDIR" \
      "extract result=fail method=${_METHOD} missing=Open Lecturer.exe instDir=$INSTDIR"
  ${Else}
    !insertmacro OPEN_LECTURER_SLOG "event=extract result=ok method=${_METHOD} detail=customFiles_${OPEN_LECTURER_TARGET_ARCH}"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_SESSION_SUCCESS
  !insertmacro OPEN_LECTURER_SLOG "event=session-end result=success detail=customInstall"
!macroend

!endif
