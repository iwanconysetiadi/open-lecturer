; x64 architecture entry for the NSIS installer.

!include "x64.nsh"

!define OPEN_LECTURER_TARGET_ARCH "x64"
!define OPEN_LECTURER_RUNTIME_KEY "win32-x64"
!define OPEN_LECTURER_EXTRACT_METHOD "7z"

!addincludedir "${PROJECT_DIR}\resources\windows"
!include "installer-common.nsh"

!macro customHeader
  !insertmacro OPEN_LECTURER_INSTALLER_CUSTOM_HEADER
!macroend

!macro preInit
  !insertmacro OPEN_LECTURER_INSTALLER_PREINIT
!macroend

!macro customFiles_x64
  !insertmacro OPEN_LECTURER_LOG_EXTRACT_RESULT "7z"
!macroend

; Architecture guard. Inserted from OPEN_LECTURER_INSTALLER_PREINIT (preInit) so it runs before any
; registry mutation, replacing the old .onVerifyInstDir placement which fired after customInit
; had already healed/cleared/repaired an existing install's registry. (Sentry ELECTRON-3BX)
; Rejection policy is unchanged: an x64 build refuses both x86 and ARM64 machines.
!macro OPEN_LECTURER_ASSERT_TARGET_ARCH
  Var /GLOBAL Open LecturerActualArch
  ${If} ${IsNativeARM64}
    !insertmacro OPEN_LECTURER_DETECT_NATIVE_ARCH $Open LecturerActualArch
    !insertmacro OPEN_LECTURER_FAIL_UX \
      "${OPEN_LECTURER_E_ARCH_MISMATCH}" \
      "target=x64 actual=$Open LecturerActualArch" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ZH}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_EN}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ACTION_ZH}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ACTION_EN}" \
      "target=x64 actual=$Open LecturerActualArch" \
      "target=x64 actual=$Open LecturerActualArch"
  ${ElseIfNot} ${RunningX64}
    !insertmacro OPEN_LECTURER_DETECT_NATIVE_ARCH $Open LecturerActualArch
    !insertmacro OPEN_LECTURER_FAIL_UX \
      "${OPEN_LECTURER_E_ARCH_MISMATCH}" \
      "target=x64 actual=$Open LecturerActualArch" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ZH}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_EN}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ACTION_ZH}" \
      "${OPEN_LECTURER_MSG_ARCH_MISMATCH_ACTION_EN}" \
      "target=x64 actual=$Open LecturerActualArch" \
      "target=x64 actual=$Open LecturerActualArch"
  ${EndIf}
!macroend
