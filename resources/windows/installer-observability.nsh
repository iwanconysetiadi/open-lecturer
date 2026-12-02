!ifndef OPEN_LECTURER_INSTALLER_OBSERVABILITY_NSH
!define OPEN_LECTURER_INSTALLER_OBSERVABILITY_NSH

!define OPEN_LECTURER_APP_EXECUTABLE_FILENAME "Open Lecturer.exe"
!define OPEN_LECTURER_FALLBACK_LOG "open-lecturer-installer-${VERSION}-fallback-log.jsonl"

!pragma warning disable 6001
Var /GLOBAL Open LecturerSessionId
Var /GLOBAL Open LecturerIsUpdated
Var /GLOBAL Open LecturerSessionLogResult
Var /GLOBAL Open LecturerSessionLogPath

!macro OPEN_LECTURER_SESSION_HEADER
  !insertmacro OPEN_LECTURER_SLOG "event=header arch=${OPEN_LECTURER_TARGET_ARCH} updated=$Open LecturerIsUpdated instDir=$INSTDIR version=${VERSION} log=$Open LecturerSessionLogPath detail=customHeader"
!macroend

!macro OPEN_LECTURER_SLOG _MESSAGE
  Push $9
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$Open LecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$session = '$Open LecturerSessionId'; \
    if (-not $$session) { $$session = 'uninitialized' }; \
    $$message = '${_MESSAGE}'; \
    $$event = 'log'; \
    if ($$message -match '(^|\s)event=([^\s]+)') { $$event = $$Matches[2] } else { $$first = @($$message -split '\s+', 2)[0]; if ($$first -and $$first -notmatch '=') { $$event = $$first } }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = $$session; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$Open LecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = $$event; message = $$message }; \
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
    $$log = '$Open LecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$session = '$Open LecturerSessionId'; \
    if (-not $$session) { $$session = 'uninitialized' }; \
    $$message = '${_MESSAGE}'; \
    $$event = 'log'; \
    if ($$message -match '(^|\s)event=([^\s]+)') { $$event = $$Matches[2] } else { $$first = @($$message -split '\s+', 2)[0]; if ($$first -and $$first -notmatch '=') { $$event = $$first } }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = $$session; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$Open LecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = $$event; message = $$message }; \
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
    $$log = '$Open LecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$session = '$Open LecturerSessionId'; \
    if (-not $$session) { $$session = 'uninitialized' }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = $$session; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$Open LecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = '${_EVENT}' }; \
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
    StrCpy $Open LecturerSessionLogPath $R8
  ${EndIf}
  ClearErrors
  ${GetOptions} $R9 "--installer-session=" $R8
  ${IfNot} ${Errors}
    StrCpy $Open LecturerSessionId $R8
  ${EndIf}

  ${If} $Open LecturerSessionLogPath == ""
    nsExec::ExecToStack `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "$$id = '$Open LecturerSessionId'; if (-not $$id) { $$id = [guid]::NewGuid().ToString('N').Substring(0,12) }; $$stamp = Get-Date -Format 'yyyyMMdd'; $$name = 'open-lecturer-installer-${VERSION}-' + $$stamp + '-log.jsonl'; $$log = Join-Path $$env:TEMP $$name; [Console]::Out.Write($$id + '|' + $$log)"`
    Pop $Open LecturerSessionLogResult
    Pop $Open LecturerSessionLogResult
    StrCpy $Open LecturerSessionId $Open LecturerSessionLogResult 12
    StrCpy $Open LecturerSessionLogPath $Open LecturerSessionLogResult 1024 13
  ${ElseIf} $Open LecturerSessionId == ""
    nsExec::ExecToStack `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "[Console]::Out.Write([guid]::NewGuid().ToString('N').Substring(0,12))"`
    Pop $Open LecturerSessionLogResult
    Pop $Open LecturerSessionLogResult
    StrCpy $Open LecturerSessionId $Open LecturerSessionLogResult
  ${EndIf}

  ClearErrors
  ${GetOptions} $R9 "--updated" $R8
  StrCpy $Open LecturerIsUpdated "0"
  ${IfNot} ${Errors}
    StrCpy $Open LecturerIsUpdated "1"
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
