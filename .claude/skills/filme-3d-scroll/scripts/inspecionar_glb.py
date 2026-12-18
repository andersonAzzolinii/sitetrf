"""Raio-x de um .glb sem abrir o Blender: arvore de nos, materiais, imagens e caixas.

Uso:
    python -I inspecionar_glb.py <modelo.glb> [profundidade_max=3]

Mostra:
- a arvore de nos com translation/rotation/scale (o que da para animar por nome);
- materiais e imagens embutidas;
- a caixa (min/max) de cada no raiz em coordenadas do mundo, ja convertendo
  posicoes quantizadas (KHR_mesh_quantization, accessors normalized), que de outro
  modo aparecem como numeros absurdos (+-3e7).
Lembre: o GLTFLoader do three troca espacos por "_" nos nomes dos nos
(PropertyBinding.sanitizeNodeName). Procure por nome normalizado, nao literal.
"""
import json
import struct
import sys
sys.stdout.reconfigure(encoding="utf-8")

arquivo = sys.argv[1]
prof = int(sys.argv[2]) if len(sys.argv) > 2 else 3
d = open(arquivo, 'rb').read()
n = struct.unpack('<I', d[12:16])[0]
j = json.loads(d[20:20 + n])
N = j['nodes']
DIV = {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}


def q2m(q):
    x, y, z, w = q
    return [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
            [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
            [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]


def trs(nd):
    if 'matrix' in nd:
        m = nd['matrix']
        return [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]], [m[12], m[13], m[14]]
    s = nd.get('scale', [1, 1, 1])
    r = q2m(nd.get('rotation', [0, 0, 0, 1]))
    return [[r[k][l] * s[l] for l in range(3)] for k in range(3)], nd.get('translation', [0, 0, 0])


caixas = {}


def andar(i, M, t, raiz, nivel):
    nd = N[i]
    R, tr = trs(nd)
    nt = [t[k] + sum(M[k][l] * tr[l] for l in range(3)) for k in range(3)]
    nM = [[sum(M[k][m] * R[m][l] for m in range(3)) for l in range(3)] for k in range(3)]
    if nivel <= prof:
        print('  ' * nivel + str(nd.get('name')), nd.get('translation'), nd.get('rotation'), nd.get('scale'), 'malha' if 'mesh' in nd else '')
    if 'mesh' in nd:
        for p in j['meshes'][nd['mesh']]['primitives']:
            a = j['accessors'][p['attributes']['POSITION']]
            dv = DIV.get(a['componentType'], 1) if a.get('normalized') else 1
            mn = [v / dv for v in a['min']]
            mx = [v / dv for v in a['max']]
            for cx in (mn[0], mx[0]):
                for cy in (mn[1], mx[1]):
                    for cz in (mn[2], mx[2]):
                        w = [nt[k] + nM[k][0] * cx + nM[k][1] * cy + nM[k][2] * cz for k in range(3)]
                        b = caixas.setdefault(raiz, [[1e18] * 3, [-1e18] * 3])
                        for k in range(3):
                            b[0][k] = min(b[0][k], w[k])
                            b[1][k] = max(b[1][k], w[k])
    for c in nd.get('children', []):
        andar(c, nM, nt, raiz, nivel + 1)


for r0 in j['scenes'][0]['nodes']:
    andar(r0, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 0, 0], N[r0].get('name'), 0)
print('\nmateriais:', [m.get('name') for m in j.get('materials', [])])
print('imagens:', [i.get('name') for i in j.get('images', [])])
print('animacoes:', len(j.get('animations', [])), '| extensoes:', j.get('extensionsUsed'))
print('\ncaixas no mundo (min, max):')
for k, (lo, hi) in caixas.items():
    print('  ', k, [round(x, 4) for x in lo], [round(x, 4) for x in hi])
