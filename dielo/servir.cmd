@echo off
REM Serve o acervo da Dielo em http://localhost:8090
REM O lancamento 3D (gelatos.html) carrega o modelo GLB e modulos JS, que o
REM navegador so permite via HTTP. O restante do acervo tambem abre direto do disco.
cd /d "%~dp0"
echo.
echo   Acervo Dielo em  http://localhost:8090/
echo   Lancamento 3D:   http://localhost:8090/gelatos.html
echo   Ctrl+C para parar.
echo.
start "" http://localhost:8090/gelatos.html
python -m http.server 8090
