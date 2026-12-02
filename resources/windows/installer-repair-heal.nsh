!ifndef OPEN_LECTURER_INSTALLER_REPAIR_HEAL_NSH
!define OPEN_LECTURER_INSTALLER_REPAIR_HEAL_NSH

Var /GLOBAL Open LecturerRegistryInstallIsValid
Var /GLOBAL Open LecturerInnerFailureSummary
Var /GLOBAL Open LecturerInnerRootCode
Var /GLOBAL Open LecturerInnerFailureReadResult

!macro OPEN_LECTURER_READ_LAST_INNER_FAILURE
  InitPluginsDir
  StrCpy $Open LecturerInnerRootCode ""
  StrCpy $Open LecturerInnerFailureSummary "No specific locking process was identified. Close Open Lecturer, terminals, editors, and file managers opened in the install folder."
  nsExec::ExecToStack `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$logPath = '$Open LecturerSessionLogPath'; \
    $$summary = 'No specific locking process was identified. Close Open Lecturer, terminals, editors, and file managers opened in the install folder.'; \
    $$code = ''; \
    if ($$logPath -and (Test-Path -LiteralPath $$logPath)) { \
      $$events = @(Get-Content -LiteralPath $$logPath -ErrorAction SilentlyContinue | ForEach-Object { try { $$_ | ConvertFrom-Json } catch { $$null } } | Where-Object { $$_ }); \
      $$failure = @($$events | Where-Object { $$_.event -eq 'failure' -and $$_.updated -eq $$true } | Select-Object -Last 1)[0]; \
      if (-not $$failure) { $$failure = @($$events | Where-Object { $$_.event -eq 'failure' } | Select-Object -Last 1)[0] }; \
      if ($$failure) { \
        $$code = ([string]$$failure.code).Trim(); \
        $$phase = ([string]$$failure.phase).Trim(); \
        $$path = ([string]$$failure.failedPath).Trim(); \
        $$blocking = ''; \
        $$processes = @($$failure.blockingProcesses); \
        if ($$processes.Count -gt 0) { $$blocking = (@($$processes | ForEach-Object { if ($$_.pid) { [string]$$_.name + '(' + [string]$$_.pid + ')' } else { [string]$$_.name } }) -join ', ') }; \
        if (-not $$blocking) { $$blocking = ([string]$$failure.message).Trim() }; \
        if (-not $$blocking) { $$blocking = 'Windows did not identify a specific locking process. Close terminals, editors, and file managers opened in the install folder.' }; \
        $$parts = @('- Outer installer: previous uninstaller exited with code $R0', ('- Inner failure: ' + $$code + ' phase ' + $$phase)); \
        if ($$path) { $$parts += ('- File or folder: ' + $$path) }; \
        $$parts += ('- Blocking process: ' + $$blocking); \
        $$summary = $$parts -join [Environment]::NewLine; \
      } \
    }; \
    if (-not $$code) { $$code = '-----' }; \
    [Console]::Out.Write($$code + '|' + $$summary) \
  }"`
  Pop $Open LecturerInnerFailureReadResult
  Pop $Open LecturerInnerFailureReadResult
  StrCpy $Open LecturerInnerRootCode $Open LecturerInnerFailureReadResult 5
  ${If} $Open LecturerInnerRootCode == "-----"
    StrCpy $Open LecturerInnerRootCode ""
  ${EndIf}
  StrCpy $Open LecturerInnerFailureSummary $Open LecturerInnerFailureReadResult 4096 6
!macroend

!macro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR _PHASE
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$Open LecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$path = '$INSTDIR\${UNINSTALL_FILENAME}'; \
    $$item = Get-Item -LiteralPath $$path -ErrorAction SilentlyContinue; \
    $$version = if ($$item) { $$item.VersionInfo.ProductVersion } else { '' }; \
    $$length = if ($$item) { $$item.Length } else { '' }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = '$Open LecturerSessionId'; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$Open LecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = 'uninstaller-repair'; phase = '${_PHASE}'; path = $$path; exists = [bool]$$item; productVersion = $$version; length = $$length }; \
    Add-Content -LiteralPath $$log -Encoding UTF8 -Value ($$payload | ConvertTo-Json -Compress -Depth 8) \
  }"`
  Pop $Open LecturerRepairLogResult
!macroend

!macro OPEN_LECTURER_REPAIR_INSTALLED_UNINSTALLER
  Var /GLOBAL Open LecturerInstalledUninstaller
  Var /GLOBAL Open LecturerBundledUninstaller
  Var /GLOBAL Open LecturerRepairLogResult

  !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "before"
  StrCpy $Open LecturerInstalledUninstaller "$INSTDIR\${UNINSTALL_FILENAME}"

  InitPluginsDir
  StrCpy $Open LecturerBundledUninstaller "$PLUGINSDIR\Open Lecturer-fixed-uninstaller.exe"
  SetOverwrite on
  File "/oname=$PLUGINSDIR\Open Lecturer-fixed-uninstaller.exe" "${UNINSTALLER_OUT_FILE}"

  ${If} ${FileExists} "$Open LecturerInstalledUninstaller"
    ClearErrors
    CopyFiles /SILENT "$Open LecturerBundledUninstaller" "$Open LecturerInstalledUninstaller"
    ${If} ${Errors}
      !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "copy-failed-retry"
      !insertmacro OPEN_LECTURER_STOP_APP_PROCESSES
      Sleep 1000

      ClearErrors
      CopyFiles /SILENT "$Open LecturerBundledUninstaller" "$Open LecturerInstalledUninstaller"
      ${If} ${Errors}
        ${If} ${FileExists} "$Open LecturerBundledUninstaller"
          !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "copy-failed-using-bundled"
          !insertmacro OPEN_LECTURER_LOG_EVENT "event=uninstaller-repair phase=copy-failed-using-bundled"
        ${Else}
          !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_BILINGUAL ${OPEN_LECTURER_E_UNINSTALLER_COPY_OR_REBUILD_FAILED} "uninstaller-repair copy-failed-retry-bundled-missing" "${OPEN_LECTURER_MSG_UNINSTALLER_COPY_LOCKED_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_COPY_LOCKED_ZH}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_ZH}"
        ${EndIf}
      ${Else}
        !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "after-copy-retry"
      ${EndIf}
    ${Else}
      !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "after-copy"
    ${EndIf}
  ${Else}
    ClearErrors
    CopyFiles /SILENT "$Open LecturerBundledUninstaller" "$Open LecturerInstalledUninstaller"
    ${If} ${Errors}
      !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_BILINGUAL ${OPEN_LECTURER_E_UNINSTALLER_COPY_OR_REBUILD_FAILED} "uninstaller-repair rebuild-failed" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_FAILED_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_FAILED_ZH}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_ZH}"
    ${EndIf}

    ${IfNot} ${FileExists} "$Open LecturerInstalledUninstaller"
      !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_BILINGUAL ${OPEN_LECTURER_E_UNINSTALLER_COPY_OR_REBUILD_FAILED} "uninstaller-repair rebuild-missing-after-copy" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_MISSING_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_MISSING_ZH}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_ZH}"
    ${EndIf}

    !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "rebuilt"
    !insertmacro OPEN_LECTURER_LOG_EVENT "event=uninstaller-repair phase=rebuilt"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_HEAL_INSTALL_REGISTRY
  Var /GLOBAL Open LecturerRegInstallLocation
  Var /GLOBAL Open LecturerRegUninstallString
  Var /GLOBAL Open LecturerRegInstallExe

  StrCpy $Open LecturerRegistryInstallIsValid "0"

  ReadRegStr $Open LecturerRegInstallLocation SHCTX "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ReadRegStr $Open LecturerRegUninstallString SHCTX "${UNINSTALL_REGISTRY_KEY}" "UninstallString"

  ${If} $Open LecturerRegInstallLocation == ""
    !insertmacro OPEN_LECTURER_LOG_EVENT "event=registry-heal phase=missing-install-location uninstallString=$Open LecturerRegUninstallString"
    !insertmacro OPEN_LECTURER_CLEAR_INSTALL_REGISTRY "missing-install-location"
  ${Else}
    StrCpy $Open LecturerRegInstallExe "$Open LecturerRegInstallLocation\${OPEN_LECTURER_APP_EXECUTABLE_FILENAME}"
    ${If} ${FileExists} "$Open LecturerRegInstallExe"
      StrCpy $INSTDIR "$Open LecturerRegInstallLocation"
      StrCpy $Open LecturerRegistryInstallIsValid "1"
      !insertmacro OPEN_LECTURER_LOG_EVENT "event=registry-heal phase=valid-install-location instDir=$INSTDIR uninstallString=$Open LecturerRegUninstallString"
    ${Else}
      !insertmacro OPEN_LECTURER_LOG_EVENT "event=registry-heal phase=stale-install-location installLocation=$Open LecturerRegInstallLocation uninstallString=$Open LecturerRegUninstallString"
      !insertmacro OPEN_LECTURER_CLEAR_INSTALL_REGISTRY "stale-install-location"
    ${EndIf}
  ${EndIf}
!macroend

!macro OPEN_LECTURER_LOG_UNINSTALL_RESULT _ROOT_KEY _HAD_ERRORS
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$Open LecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = '$Open LecturerSessionId'; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$Open LecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = 'uninstall-result'; root = '${_ROOT_KEY}'; launchErrors = '${_HAD_ERRORS}'; exitCode = '$R0' }; \
    Add-Content -LiteralPath $$log -Encoding UTF8 -Value ($$payload | ConvertTo-Json -Compress -Depth 8) \
  }"`
  Pop $Open LecturerUninstallLogResult
!macroend

!macro OPEN_LECTURER_HANDLE_UNINSTALL_RESULT _ROOT_KEY _LABEL_PREFIX
  ${If} ${Errors}
    StrCpy $Open LecturerUninstallHadErrors "1"
  ${Else}
    StrCpy $Open LecturerUninstallHadErrors "0"
  ${EndIf}

  !insertmacro OPEN_LECTURER_LOG_UNINSTALL_RESULT "${_ROOT_KEY}" "$Open LecturerUninstallHadErrors"

  ${If} $Open LecturerUninstallHadErrors == "1"
    DetailPrint `Uninstall was not successful. Not able to launch uninstaller!`
    Return
  ${EndIf}

  ${If} $R0 != 0
      DetailPrint `Uninstall was not successful. Uninstaller error code: $R0.`
      !insertmacro OPEN_LECTURER_READ_LAST_INNER_FAILURE
      ${If} $Open LecturerLockerList != ""
        StrCpy $Open LecturerInnerFailureSummary "- Failure: previous uninstaller failed with exit code $R0$\r$\n- File or folder: $INSTDIR$\r$\n- Blocking process: $Open LecturerLockerList"
      ${EndIf}
      !insertmacro OPEN_LECTURER_LOG_EVENT "event=old-uninstaller-failed action=report exitCode=$R0 lockers=$Open LecturerLockerList uninstallerDetail=$Open LecturerInnerFailureSummary"
      ${If} $Open LecturerInnerRootCode != ""
        !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_ROOTED_BILINGUAL_DIAGNOSTICS "$Open LecturerInnerRootCode" ${OPEN_LECTURER_E_OLD_UNINSTALL_FAILED} "old-uninstaller exitCode=$R0 lockers=$Open LecturerLockerList uninstallerDetail=$Open LecturerInnerFailureSummary" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_ZH}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_ZH}" "$Open LecturerInnerFailureSummary" "$Open LecturerInnerFailureSummary"
      ${Else}
        !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_BILINGUAL_DIAGNOSTICS ${OPEN_LECTURER_E_OLD_UNINSTALL_FAILED} "old-uninstaller exitCode=$R0 lockers=$Open LecturerLockerList uninstallerDetail=$Open LecturerInnerFailureSummary" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_ZH}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_ZH}" "$Open LecturerInnerFailureSummary" "$Open LecturerInnerFailureSummary"
      ${EndIf}
  ${EndIf}
!macroend

!macro customInit
  !insertmacro OPEN_LECTURER_HEAL_INSTALL_REGISTRY
  ${If} $Open LecturerRegistryInstallIsValid == "1"
    !insertmacro OPEN_LECTURER_REPAIR_INSTALLED_UNINSTALLER
  ${EndIf}
!macroend

!macro customUnInstallCheck
  !insertmacro OPEN_LECTURER_HANDLE_UNINSTALL_RESULT "SHELL_CONTEXT" "shctx"
!macroend

!macro customUnInstallCheckCurrentUser
  !insertmacro OPEN_LECTURER_HANDLE_UNINSTALL_RESULT "HKEY_CURRENT_USER" "hkcu"
!macroend

!endif
