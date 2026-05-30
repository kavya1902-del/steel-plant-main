@echo off
cd /d d:\cubeai\vizag-steel

echo Deleting redundant backend docs...
del /q backend\ARCHITECTURE_CURRENT_VS_PRODUCTION.txt 2>nul
del /q backend\COMPLETION_SUMMARY.txt 2>nul
del /q backend\EXECUTIVE_SUMMARY.txt 2>nul
del /q backend\FILE_REFERENCE_GUIDE.md 2>nul
del /q backend\IMPLEMENTATION_CHECKLIST.md 2>nul
del /q backend\IMPLEMENTATION_SUMMARY.md 2>nul
del /q backend\INSTALLATION_COMPLETE.txt 2>nul
del /q backend\MOCK_DATA_ADDED.txt 2>nul
del /q backend\README_SLAG_MODULE.md 2>nul
del /q backend\READ_ME_FIRST.txt 2>nul
del /q backend\REVIEW_START_HERE.md 2>nul
del /q backend\REVIEW_SUMMARY.txt 2>nul
del /q backend\SLAG_MODULE_IMPLEMENTATION.md 2>nul
del /q backend\SLAG_MODULE_QUICK_REF.txt 2>nul

echo Deleting redundant root docs...
del /q REVIEW_COMPLETE.txt 2>nul
del /q REVIEW_DOCUMENTS_INDEX.md 2>nul
del /q FINAL_SUMMARY.md 2>nul
del /q POSTER_SUMMARY.txt 2>nul
del /q backend\KEEP_THESE_DELETE_OTHERS.txt 2>nul

echo.
echo ✅ Cleanup complete!
echo.
echo Kept files:
echo - ARCHITECTURE_REVIEW.md
echo - QUICK_FIX_GUIDE.md
echo - PRODUCTION_ROADMAP.md
echo - COMPREHENSIVE_ARCHITECTURE_REVIEW.md
echo - MOCK_DATA_GUIDE.md
echo - TEST_SCENARIOS.md
echo - AI_automation.docx
echo.
pause
