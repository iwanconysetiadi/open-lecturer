!ifndef OPEN_LECTURER_INSTALLER_REPAIR_HEAL_NSH
!define OPEN_LECTURER_INSTALLER_REPAIR_HEAL_NSH

Var /GLOBAL OpenLecturerRegistryInstallIsValid
Var /GLOBAL OpenLecturerInnerFailureSummary
Var /GLOBAL OpenLecturerInnerRootCode
Var /GLOBAL OpenLecturerInnerFailureReadResult

!macro OPEN_LECTURER_READ_LAST_INNER_FAILURE
  InitPluginsDir
  StrCpy $OpenLecturerInnerRootCode ""
  StrCpy $OpenLecturerInnerFailureSummary "No specific locking process was identified. Close Open Lecturer, terminals, editors, and file managers opened in the install folder."
  nsExec::ExecToStack `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$logPath = '$OpenLecturerSessionLogPath'; \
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
  Pop $OpenLecturerInnerFailureReadResult
  Pop $OpenLecturerInnerFailureReadResult
  StrCpy $OpenLecturerInnerRootCode $OpenLecturerInnerFailureReadResult 5
  ${If} $OpenLecturerInnerRootCode == "-----"
    StrCpy $OpenLecturerInnerRootCode ""
  ${EndIf}
  StrCpy $OpenLecturerInnerFailureSummary $OpenLecturerInnerFailureReadResult 4096 6
!macroend

!macro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR _PHASE
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$OpenLecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$path = '$INSTDIR\${UNINSTALL_FILENAME}'; \
    $$item = Get-Item -LiteralPath $$path -ErrorAction SilentlyContinue; \
    $$version = if ($$item) { $$item.VersionInfo.ProductVersion } else { '' }; \
    $$length = if ($$item) { $$item.Length } else { '' }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = '$OpenLecturerSessionId'; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$OpenLecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = 'uninstaller-repair'; phase = '${_PHASE}'; path = $$path; exists = [bool]$$item; productVersion = $$version; length = $$length }; \
    Add-Content -LiteralPath $$log -Encoding UTF8 -Value ($$payload | ConvertTo-Json -Compress -Depth 8) \
  }"`
  Pop $OpenLecturerRepairLogResult
!macroend

!macro OPEN_LECTURER_REPAIR_INSTALLED_UNINSTALLER
  Var /GLOBAL OpenLecturerInstalledUninstaller
  Var /GLOBAL OpenLecturerBundledUninstaller
  Var /GLOBAL OpenLecturerRepairLogResult

  !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "before"
  StrCpy $OpenLecturerInstalledUninstaller "$INSTDIR\${UNINSTALL_FILENAME}"

  InitPluginsDir
  StrCpy $OpenLecturerBundledUninstaller "$PLUGINSDIR\Open Lecturer-fixed-uninstaller.exe"
  SetOverwrite on
  File "/oname=$PLUGINSDIR\Open Lecturer-fixed-uninstaller.exe" "${UNINSTALLER_OUT_FILE}"

  ${If} ${FileExists} "$OpenLecturerInstalledUninstaller"
    ClearErrors
    CopyFiles /SILENT "$OpenLecturerBundledUninstaller" "$OpenLecturerInstalledUninstaller"
    ${If} ${Errors}
      !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "copy-failed-retry"
      !insertmacro OPEN_LECTURER_STOP_APP_PROCESSES
      Sleep 1000

      ClearErrors
      CopyFiles /SILENT "$OpenLecturerBundledUninstaller" "$OpenLecturerInstalledUninstaller"
      ${If} ${Errors}
        ${If} ${FileExists} "$OpenLecturerBundledUninstaller"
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
    CopyFiles /SILENT "$OpenLecturerBundledUninstaller" "$OpenLecturerInstalledUninstaller"
    ${If} ${Errors}
      !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_BILINGUAL ${OPEN_LECTURER_E_UNINSTALLER_COPY_OR_REBUILD_FAILED} "uninstaller-repair rebuild-failed" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_FAILED_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_FAILED_ZH}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_ZH}"
    ${EndIf}

    ${IfNot} ${FileExists} "$OpenLecturerInstalledUninstaller"
      !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_BILINGUAL ${OPEN_LECTURER_E_UNINSTALLER_COPY_OR_REBUILD_FAILED} "uninstaller-repair rebuild-missing-after-copy" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_MISSING_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REBUILD_MISSING_ZH}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_EN}" "${OPEN_LECTURER_MSG_UNINSTALLER_REPAIR_ACTION_ZH}"
    ${EndIf}

    !insertmacro OPEN_LECTURER_LOG_UNINSTALLER_REPAIR "rebuilt"
    !insertmacro OPEN_LECTURER_LOG_EVENT "event=uninstaller-repair phase=rebuilt"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_HEAL_INSTALL_REGISTRY
  Var /GLOBAL OpenLecturerRegInstallLocation
  Var /GLOBAL OpenLecturerRegUninstallString
  Var /GLOBAL OpenLecturerRegInstallExe

  StrCpy $OpenLecturerRegistryInstallIsValid "0"

  ReadRegStr $OpenLecturerRegInstallLocation SHCTX "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ReadRegStr $OpenLecturerRegUninstallString SHCTX "${UNINSTALL_REGISTRY_KEY}" "UninstallString"

  ${If} $OpenLecturerRegInstallLocation == ""
    !insertmacro OPEN_LECTURER_LOG_EVENT "event=registry-heal phase=missing-install-location uninstallString=$OpenLecturerRegUninstallString"
    !insertmacro OPEN_LECTURER_CLEAR_INSTALL_REGISTRY "missing-install-location"
  ${Else}
    StrCpy $OpenLecturerRegInstallExe "$OpenLecturerRegInstallLocation\${OPEN_LECTURER_APP_EXECUTABLE_FILENAME}"
    ${If} ${FileExists} "$OpenLecturerRegInstallExe"
      StrCpy $INSTDIR "$OpenLecturerRegInstallLocation"
      StrCpy $OpenLecturerRegistryInstallIsValid "1"
      !insertmacro OPEN_LECTURER_LOG_EVENT "event=registry-heal phase=valid-install-location instDir=$INSTDIR uninstallString=$OpenLecturerRegUninstallString"
    ${Else}
      !insertmacro OPEN_LECTURER_LOG_EVENT "event=registry-heal phase=stale-install-location installLocation=$OpenLecturerRegInstallLocation uninstallString=$OpenLecturerRegUninstallString"
      !insertmacro OPEN_LECTURER_CLEAR_INSTALL_REGISTRY "stale-install-location"
    ${EndIf}
  ${EndIf}
!macroend

!macro OPEN_LECTURER_LOG_UNINSTALL_RESULT _ROOT_KEY _HAD_ERRORS
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$log = '$OpenLecturerSessionLogPath'; \
    if (-not $$log) { $$log = Join-Path $$env:TEMP '${OPEN_LECTURER_FALLBACK_LOG}' }; \
    $$payload = [ordered]@{ schemaVersion = 1; ts = (Get-Date -Format o); session = '$OpenLecturerSessionId'; version = '${VERSION}'; arch = '${OPEN_LECTURER_TARGET_ARCH}'; updated = ('$OpenLecturerIsUpdated' -eq '1'); instDir = '$INSTDIR'; event = 'uninstall-result'; root = '${_ROOT_KEY}'; launchErrors = '${_HAD_ERRORS}'; exitCode = '$R0' }; \
    Add-Content -LiteralPath $$log -Encoding UTF8 -Value ($$payload | ConvertTo-Json -Compress -Depth 8) \
  }"`
  Pop $OpenLecturerUninstallLogResult
!macroend

!macro OPEN_LECTURER_HANDLE_UNINSTALL_RESULT _ROOT_KEY _LABEL_PREFIX
  ${If} ${Errors}
    StrCpy $OpenLecturerUninstallHadErrors "1"
  ${Else}
    StrCpy $OpenLecturerUninstallHadErrors "0"
  ${EndIf}

  !insertmacro OPEN_LECTURER_LOG_UNINSTALL_RESULT "${_ROOT_KEY}" "$OpenLecturerUninstallHadErrors"

  ${If} $OpenLecturerUninstallHadErrors == "1"
    DetailPrint `Uninstall was not successful. Not able to launch uninstaller!`
    Return
  ${EndIf}

  ${If} $R0 != 0
      DetailPrint `Uninstall was not successful. Uninstaller error code: $R0.`
      !insertmacro OPEN_LECTURER_READ_LAST_INNER_FAILURE
      ${If} $OpenLecturerLockerList != ""
        StrCpy $OpenLecturerInnerFailureSummary "- Failure: previous uninstaller failed with exit code $R0$\r$\n- File or folder: $INSTDIR$\r$\n- Blocking process: $OpenLecturerLockerList"
      ${EndIf}
      !insertmacro OPEN_LECTURER_LOG_EVENT "event=old-uninstaller-failed action=report exitCode=$R0 lockers=$OpenLecturerLockerList uninstallerDetail=$OpenLecturerInnerFailureSummary"
      ${If} $OpenLecturerInnerRootCode != ""
        !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_ROOTED_BILINGUAL_DIAGNOSTICS "$OpenLecturerInnerRootCode" ${OPEN_LECTURER_E_OLD_UNINSTALL_FAILED} "old-uninstaller exitCode=$R0 lockers=$OpenLecturerLockerList uninstallerDetail=$OpenLecturerInnerFailureSummary" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_ZH}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_ZH}" "$OpenLecturerInnerFailureSummary" "$OpenLecturerInnerFailureSummary"
      ${Else}
        !insertmacro OPEN_LECTURER_FAIL_REPORTABLE_BILINGUAL_DIAGNOSTICS ${OPEN_LECTURER_E_OLD_UNINSTALL_FAILED} "old-uninstaller exitCode=$R0 lockers=$OpenLecturerLockerList uninstallerDetail=$OpenLecturerInnerFailureSummary" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_FAILED_ZH}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_EN}" "${OPEN_LECTURER_MSG_OLD_UNINSTALL_ACTION_ZH}" "$OpenLecturerInnerFailureSummary" "$OpenLecturerInnerFailureSummary"
      ${EndIf}
  ${EndIf}
!macroend

!macro customInit
  !insertmacro OPEN_LECTURER_HEAL_INSTALL_REGISTRY
  ${If} $OpenLecturerRegistryInstallIsValid == "1"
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
