# Torfresma · estudos de movimento

Assista a [TRF-Robo-Scroll.mp4](videos/TRF-Robo-Scroll.mp4) para ver a proposta em 10 segundos. O vídeo simula a rolagem da página com o modelo IRB 4600 e a garra 11002495. A experiência do site está em [trf-site](../trf-site). Os estudos ficam fora da pasta pública.

| Tempo | Ação |
| --- | --- |
| 0 – 3,7 s | A câmera se aproxima da garra, que fecha sobre o I e leva o texto plano até a posição final. |
| 3,7 – 5,5 s | A garra aciona o botão de reprodução. O círculo cresce até ocupar a tela. |
| 5,5 – 7,7 s | O produto entra na caixa. A esteira leva a caixa até o robô de paletização. |
| 7,7 – 10 s | A garra ergue o botão de contato, solta e recua. |

## Arquivos

- [Vídeos](videos/) reúne os filmes de conceito, os testes de iluminação e as versões de estúdio. Os MP4 foram reunidos sem áudio. A segunda versão de Torfresma-Motion aparece uma vez, com o sufixo v2.
- [Previews](previews/) contém as simulações em HTML. Abra cada arquivo em um navegador com WebGL.
- [Modelos](modelos/) contém a cena de encaixotamento. Os modelos do braço e da garra estão em [media](../trf-site/public/assets/media/).
- [Editorial](editorial/) reúne o inventário de conteúdo e as propostas de narrativa por seção.
- [Histórico](historico/) preserva as três versões do patch da home. A versão atual já está no código.
- [Produção](producao/) reúne a câmera, a iluminação, a composição e o trecho da linha usado no filme de 10 segundos.

## Renderizar o filme

Use Node.js 24, FFmpeg com libx264 no PATH e a fonte Roboto instalada. Na raiz do repositório, execute

```sh
cd estudos-trf/producao
npm install
npm run render
```

O script utiliza a cinemática de [gripStudy.ts](../trf-site/src/lib/gripStudy.ts). As imagens intermediárias e os pontos de contato ficam em `.cache`. Para recalcular a cena após modificar a geometria, a câmera ou as luzes, remova essa pasta gerada antes de iniciar. Para alterar somente os textos e os cortes, rode `node edit.cjs` após a primeira renderização.

A saída substitui o arquivo `videos/TRF-Robo-Scroll.mp4` em H.264, 1280 × 720, 24 quadros por segundo e sem áudio.
