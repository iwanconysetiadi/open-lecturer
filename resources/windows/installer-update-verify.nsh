!ifndef OPEN_LECTURER_INSTALLER_UPDATE_VERIFY_NSH
!define OPEN_LECTURER_INSTALLER_UPDATE_VERIFY_NSH

Var /GLOBAL Open LecturerUninstallHadErrors
Var /GLOBAL Open LecturerUninstallLogResult
Var /GLOBAL Open LecturerVerifyResourceResult
Var /GLOBAL Open LecturerUpdatedAppExitWaitResult
Var /GLOBAL Open LecturerActiveMarkerExecResult
Var /GLOBAL Open LecturerActiveMarkerResult

!define OPEN_LECTURER_ACTIVE_INSTALLER_MARKER "open-lecturer-installer-active.marker"

!macro OPEN_LECTURER_BRING_UPDATED_INSTALLER_TO_FRONT
  ${If} ${isUpdated}
    BringToFront
    !insertmacro OPEN_LECTURER_SLOG "event=updated-installer-foreground action=bring-to-front"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_WAIT_FOR_UPDATED_APP_EXIT
  ${If} ${isUpdated}
    !insertmacro OPEN_LECTURER_SLOG "event=updated-app-exit-wait phase=start"
    StrCpy $Open LecturerUpdatedAppExitWaitResult "0"

    nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
      $$ErrorActionPreference = 'SilentlyContinue'; \
      $$deadline = (Get-Date).AddSeconds(10); \
      $$target = [System.IO.Path]::GetFullPath((Join-Path '$INSTDIR' '${OPEN_LECTURER_APP_EXECUTABLE_FILENAME}')); \
      do { \
        $$hits = @(Get-CimInstance -ClassName Win32_Process | Where-Object { \
          $$path = $$_.ExecutablePath; \
          if (-not $$path) { $$path = $$_.Path } \
          $$_.Name -ieq '${OPEN_LECTURER_APP_EXECUTABLE_FILENAME}' -and $$path -and \
          [string]::Equals([System.IO.Path]::GetFullPath($$path), $$target, [System.StringComparison]::CurrentCultureIgnoreCase) \
        }); \
        if ($$hits.Count -eq 0) { exit 0 }; \
        Start-Sleep -Milliseconds 500; \
      } while ((Get-Date) -lt $$deadline); \
      exit 1 \
    }"`
    Pop $Open LecturerUpdatedAppExitWaitResult

    ${If} $Open LecturerUpdatedAppExitWaitResult != 0
      !insertmacro OPEN_LECTURER_SLOG "event=updated-app-exit-wait phase=timeout action=stop"
      !insertmacro OPEN_LECTURER_STOP_APP_PROCESSES
    ${EndIf}

    !insertmacro OPEN_LECTURER_SLOG "event=updated-app-exit-wait phase=done result=$Open LecturerUpdatedAppExitWaitResult"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_RECORD_ACTIVE_INSTALLER_MARKER
  nsExec::ExecToStack `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$marker = Join-Path $$env:TEMP '${OPEN_LECTURER_ACTIVE_INSTALLER_MARKER}'; \
    if (-not (Test-Path -LiteralPath $$marker)) { Write-Output 'missing'; exit 0 }; \
    $$item = Get-Item -LiteralPath $$marker; \
    if ($$item.LastWriteTime -lt (Get-Date).AddHours(-2)) { Write-Output 'stale'; exit 0 }; \
    Write-Output 'active' \
  }"`
  Pop $Open LecturerActiveMarkerExecResult
  Pop $Open LecturerActiveMarkerResult
  ${If} $Open LecturerActiveMarkerResult == "active"
    !insertmacro OPEN_LECTURER_SLOG "event=installer-active-marker state=active"
  ${ElseIf} $Open LecturerActiveMarkerResult == "stale"
    !insertmacro OPEN_LECTURER_SLOG "event=installer-active-marker state=stale"
  ${Else}
    !insertmacro OPEN_LECTURER_SLOG "event=installer-active-marker state=missing"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_WRITE_ACTIVE_INSTALLER_MARKER
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
    $$ErrorActionPreference = 'SilentlyContinue'; \
    $$marker = Join-Path $$env:TEMP '${OPEN_LECTURER_ACTIVE_INSTALLER_MARKER}'; \
    Set-Content -LiteralPath $$marker -Encoding UTF8 -Value ('pid=' + $$PID + ';session=$Open LecturerSessionId;started=' + (Get-Date -Format o)) \
  }"`
  Pop $Open LecturerActiveMarkerResult
!macroend

!macro OPEN_LECTURER_CLEAR_ACTIVE_INSTALLER_MARKER
  !ifndef BUILD_UNINSTALLER
    nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -Command "& { \
      $$ErrorActionPreference = 'SilentlyContinue'; \
      Remove-Item -LiteralPath (Join-Path $$env:TEMP '${OPEN_LECTURER_ACTIVE_INSTALLER_MARKER}') -Force \
    }"`
    Pop $Open LecturerActiveMarkerResult
  !endif
!macroend

!macro OPEN_LECTURER_OVERRIDE_SINGLE_INSTANCE
!macroend

!macro OPEN_LECTURER_OVERRIDE_APP_CANNOT_BE_CLOSED_MESSAGE
  !pragma warning disable 6030
  LangString appCannotBeClosed 1033 "${OPEN_LECTURER_MSG_APP_CANNOT_BE_CLOSED_ZH}$\r$\n$\r$\n${OPEN_LECTURER_MSG_BLOCK_SEPARATOR}$\r$\n$\r$\n${OPEN_LECTURER_MSG_APP_CANNOT_BE_CLOSED_EN}"
  LangString appCannotBeClosed 2052 "${OPEN_LECTURER_MSG_APP_CANNOT_BE_CLOSED_ZH}$\r$\n$\r$\n${OPEN_LECTURER_MSG_BLOCK_SEPARATOR}$\r$\n$\r$\n${OPEN_LECTURER_MSG_APP_CANNOT_BE_CLOSED_EN}"
  !pragma warning default 6030
!macroend

!macro OPEN_LECTURER_INSTALLER_CUSTOM_HEADER
  !insertmacro OPEN_LECTURER_OVERRIDE_SINGLE_INSTANCE
  !insertmacro OPEN_LECTURER_OVERRIDE_APP_CANNOT_BE_CLOSED_MESSAGE
!macroend

!macro OPEN_LECTURER_RELEASE_INSTALL_DIR_OUTDIR
  InitPluginsDir
  SetOutPath "$PLUGINSDIR"
  StrCpy $Open LecturerCurrentOutDir "$PLUGINSDIR"
!macroend

; Resolve the machine's real native architecture (arm64 / x64 / x86) for diagnostics.
; Backed by IsWow64Process2 (via x64.nsh), so it reports the true hardware arch even when
; the installer runs under x86/x64 emulation. Replaces the old hardcoded "non-arm64" detail.
!macro OPEN_LECTURER_DETECT_NATIVE_ARCH _OUT
  ${If} ${IsNativeARM64}
    StrCpy ${_OUT} "arm64"
  ${ElseIf} ${RunningX64}
    StrCpy ${_OUT} "x64"
  ${Else}
    StrCpy ${_OUT} "x86"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_INSTALLER_PREINIT
  !ifdef BUILD_UNINSTALLER
    StrCpy $Open LecturerSessionId ""
    StrCpy $Open LecturerIsUpdated "0"
    StrCpy $Open LecturerSessionLogResult ""
    StrCpy $Open LecturerSessionLogPath "$TEMP\${OPEN_LECTURER_FALLBACK_LOG}"
    StrCpy $Open LecturerUninstallHadErrors "0"
    StrCpy $Open LecturerUninstallLogResult ""
    StrCpy $Open LecturerVerifyResourceResult ""
    StrCpy $Open LecturerUpdatedAppExitWaitResult ""
    StrCpy $Open LecturerActiveMarkerExecResult ""
    StrCpy $Open LecturerActiveMarkerResult ""
    StrCpy $Open LecturerStopResult ""
    StrCpy $Open LecturerLockerListZh ""
    StrCpy $Open LecturerLockerListEn ""
  !else
    !insertmacro OPEN_LECTURER_RELEASE_INSTALL_DIR_OUTDIR
    !insertmacro OPEN_LECTURER_SESSION_BEGIN
    !insertmacro OPEN_LECTURER_SLOG "event=installer-outdir-release outDir=$Open LecturerCurrentOutDir instDir=$INSTDIR"
    ; Guard target/machine architecture as early as possible: this runs before customInit's
    ; registry heal/clear/repair, so a wrong-arch installer aborts without mutating an existing
    ; correct-arch install's registry or uninstaller state. (Sentry ELECTRON-3BX / code E1040)
    !insertmacro OPEN_LECTURER_ASSERT_TARGET_ARCH
    !insertmacro OPEN_LECTURER_BRING_UPDATED_INSTALLER_TO_FRONT
    !insertmacro OPEN_LECTURER_RECORD_ACTIVE_INSTALLER_MARKER
    !insertmacro OPEN_LECTURER_WRITE_ACTIVE_INSTALLER_MARKER
  !endif
!macroend

!macro OPEN_LECTURER_VERIFY_REQUIRED_FILE _PATH _LABEL
  ${IfNot} ${FileExists} "${_PATH}"
    !insertmacro OPEN_LECTURER_LOG_EVENT "verify-required-file missing label=${_LABEL} path=${_PATH}"
    !insertmacro OPEN_LECTURER_FAIL_UX \
      "${OPEN_LECTURER_E_CORE_APP_FILES_INCOMPLETE}" \
      "verify-required-file missing label=${_LABEL} path=${_PATH}" \
      "${OPEN_LECTURER_MSG_VERIFY_REQUIRED_FILE_ZH} ${_LABEL}" \
      "${OPEN_LECTURER_MSG_VERIFY_REQUIRED_FILE_EN} ${_LABEL}" \
      "${OPEN_LECTURER_MSG_VERIFY_REQUIRED_FILE_ACTION_ZH}" \
      "${OPEN_LECTURER_MSG_VERIFY_REQUIRED_FILE_ACTION_EN}" \
      "verify-required-file missing label=${_LABEL} path=${_PATH}" \
      "verify-required-file missing label=${_LABEL} path=${_PATH}"
  ${Else}
    !insertmacro OPEN_LECTURER_LOG_EVENT "verify-required-file ok label=${_LABEL} path=${_PATH}"
  ${EndIf}
!macroend

!macro OPEN_LECTURER_VERIFY_CORE_APP_FILES
  !insertmacro OPEN_LECTURER_LOG_EVENT "verify-install start instDir=$INSTDIR"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\Open Lecturer.exe" "Open Lecturer.exe"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\ffmpeg.dll" "ffmpeg.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\libEGL.dll" "libEGL.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\libGLESv2.dll" "libGLESv2.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\d3dcompiler_47.dll" "d3dcompiler_47.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\dxcompiler.dll" "dxcompiler.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\dxil.dll" "dxil.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\vk_swiftshader.dll" "vk_swiftshader.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\vulkan-1.dll" "vulkan-1.dll"
  !insertmacro OPEN_LECTURER_VERIFY_REQUIRED_FILE "$INSTDIR\resources\app.asar" "resources\app.asar"
!macroend

!macro OPEN_LECTURER_VERIFY_BUNDLED_OPEN_LECTURER_CORE_RESOURCES _RUNTIME_KEY
  InitPluginsDir
  File "/oname=$PLUGINSDIR\verify-bundled-open-lecturer-core-install.ps1" "${PROJECT_DIR}\resources\windows\support\verify-bundled-open-lecturer-core-install.ps1"
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$PLUGINSDIR\verify-bundled-open-lecturer-core-install.ps1" -InstallDir "$INSTDIR" -RuntimeKey "${_RUNTIME_KEY}" -LogPath "$Open LecturerSessionLogPath"`
  Pop $Open LecturerVerifyResourceResult

  ${If} $Open LecturerVerifyResourceResult != 0
    !insertmacro OPEN_LECTURER_FAIL_UX \
      "${OPEN_LECTURER_E_BUNDLED_OPEN_LECTURER_CORE_INCOMPLETE}" \
      "event=session-end result=fail code=${OPEN_LECTURER_E_BUNDLED_OPEN_LECTURER_CORE_INCOMPLETE} detail=bundled-open-lecturer-core-incomplete runtime=${_RUNTIME_KEY} result=$Open LecturerVerifyResourceResult" \
      "${OPEN_LECTURER_MSG_BUNDLED_OPEN_LECTURER_CORE_INCOMPLETE_ZH}" \
      "${OPEN_LECTURER_MSG_BUNDLED_OPEN_LECTURER_CORE_INCOMPLETE_EN}" \
      "${OPEN_LECTURER_MSG_BUNDLED_OPEN_LECTURER_CORE_INCOMPLETE_ACTION_ZH}" \
      "${OPEN_LECTURER_MSG_BUNDLED_OPEN_LECTURER_CORE_INCOMPLETE_ACTION_EN}" \
      "bundled-open-lecturer-core-incomplete runtime=${_RUNTIME_KEY} result=$Open LecturerVerifyResourceResult instDir=$INSTDIR" \
      "bundled-open-lecturer-core-incomplete runtime=${_RUNTIME_KEY} result=$Open LecturerVerifyResourceResult instDir=$INSTDIR"
  ${EndIf}
!macroend

!macro customInstall
  !insertmacro OPEN_LECTURER_VERIFY_CORE_APP_FILES
  !insertmacro OPEN_LECTURER_VERIFY_BUNDLED_OPEN_LECTURER_CORE_RESOURCES "${OPEN_LECTURER_RUNTIME_KEY}"
  !insertmacro OPEN_LECTURER_LOG_EVENT "verify-install ok instDir=$INSTDIR"
  !insertmacro OPEN_LECTURER_CLEAR_ACTIVE_INSTALLER_MARKER
  !insertmacro OPEN_LECTURER_SESSION_SUCCESS
!macroend

!endif
