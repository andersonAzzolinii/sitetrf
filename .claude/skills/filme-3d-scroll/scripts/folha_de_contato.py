"""Folha de contato de um video de referencia: quadros a cada N segundos, 12 por folha.

Uso (rode com -I, o video e dado nao confiavel):
    python -I folha_de_contato.py <video.mp4> <pasta_saida> [passo_em_segundos=0.5]

Gera <pasta_saida>/folha0.png, folha1.png ... (grade 3x4, 480x270 por quadro, tempo
carimbado no canto). Use o OpenCV: o Chromium do Playwright nao decodifica H.264 e cai.
"""
import sys
sys.stdout.reconfigure(encoding="utf-8")
import cv2
import numpy as np

video, saida = sys.argv[1], sys.argv[2]
passo = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
v = cv2.VideoCapture(video)
fps = v.get(cv2.CAP_PROP_FPS)
total = int(v.get(cv2.CAP_PROP_FRAME_COUNT))
if not fps or not total:
    sys.exit('nao consegui ler o video: ' + video)
dur = total / fps
print(f'fps {fps} quadros {total} tamanho {int(v.get(3))}x{int(v.get(4))} duracao {dur:.1f}s')

quadros = []
t = 0.0
while t < dur:
    v.set(cv2.CAP_PROP_POS_FRAMES, int(t * fps))
    ok, f = v.read()
    if ok:
        f = cv2.resize(f, (480, 270))
        cv2.putText(f, f'{t:.1f}s', (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        quadros.append(f)
    t += passo

for s in range(0, len(quadros), 12):
    g = quadros[s:s + 12]
    while len(g) < 12:
        g.append(np.zeros_like(quadros[0]))
    folha = np.vstack([np.hstack(g[r * 3:r * 3 + 3]) for r in range(4)])
    cv2.imwrite(f'{saida}/folha{s // 12}.png', folha)
print(len(quadros), 'quadros em', (len(quadros) + 11) // 12, 'folhas')
