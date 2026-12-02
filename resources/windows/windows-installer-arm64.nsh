; ARM64 architecture entry for the NSIS installer.

!include "x64.nsh"

!define OPEN_LECTURER_TARGET_ARCH "arm64"
!define OPEN_LECTURER_RUNTIME_KEY "win32-arm64"
!define OPEN_LECTURER_EXTRACT_METHOD "zip"

!addincludedir "${PROJECT_DIR}\resources\windows"
!include "installer-common.nsh"

!macro customHeader
  !insertmacro OPEN_LECTURER_INSTALLER_CUSTOM_HEADER
!macroend

!macro preInit
  !insertmacro OPEN_LECTURER_INSTALLER_PREINIT
!macroend

!macro customFiles_arm64
  !insertmacro OPEN_LECTURER_LOG_EXTRACT_RESULT "zip"
!macroend

; Architecture guard. Inserted from OPEN_LECTURER_INSTALLER_PREINIT (preInit) so it runs before any
; registry mutation, replacing the old .onVerifyInstDir placement which fired after customInit
; had already healed/cleared/repaired an existing install's registry. (Sentry ELECTRON-3BX)
!macro OPEN_LECTURER_ASSERT_TARGET_ARCH
  Var /GLOBAL Open LecturerActualArch
  ${IfNot} ${IsNativeARM64}
    !insertmacro OPEN_LECTURER_DETECT_NATIVE_ARCH $Open LecturerActualArch
    !insertmacro OPEN_LECTURER_FAIL_UX \
      "${OPEN_LECTURER_E_ARCH_MISMATCH}" \
      "target=arm64 actual=$Open LecturerActualArch" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ZH}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_EN}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ACTION_ZH}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ACTION_EN}" \
      "target=arm64 actual=$Open LecturerActualArch" \
      "target=arm64 actual=$Open LecturerActualArch"
  ${EndIf}
!macroend
