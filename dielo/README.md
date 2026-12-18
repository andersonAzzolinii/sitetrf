# Diêlo · levantamento de conteúdo e referências 3D

Consulta em 17 de dezembro de 2026 a [dielo.com.br](https://www.dielo.com.br/). Esta pasta é independente da aplicação da Torfresma. Abra [index.html](index.html) no navegador, sem instalar dependências.

## Como explorar

- **Mapa do site** mostra as 60 rotas consultadas e os blocos na ordem original. Acesse o acervo ou confira cada página na fonte.
- **Produtos** permite pesquisar por linha, nome, volume ou sabor de 5 litros. Selecione uma embalagem para consultar as fichas e ampliar as imagens.
- **Onde encontrar** filtra os registros por estado, cidade, bairro ou nome comercial. O link de rota abre o Google Maps.
- **Blog** reúne o destaque e três páginas de listagem. Cada ficha tem data, assunto, síntese, publicação original e sugestão de vínculo comercial.
- **Estudo 3D** permite escolher entre as 21 linhas e testar paralaxe com as imagens da marca. Na tela sensível ao toque, use a barra de deslocamento. O painel usa recortes em camadas. Os modelos volumétricos da linha Gelatos de 490 ml estão disponíveis separadamente.

## Gelatos de 490 ml

Abra [Dielo-Gelatos-3D.blend](modelos/Dielo-Gelatos-3D.blend) no Blender para editar os seis potes juntos. A pasta [modelos](modelos/) também contém um arquivo Blender por sabor e o [GLB da coleção](modelos/Dielo-Gelatos-3D.glb). Os arquivos Blender foram salvos na versão 4.5.9 com as texturas incorporadas. As proporções foram estimadas pelas fotos e o verso ficou sem impressão.

As cenas contêm os modelos estáticos dos potes. Os vídeos de 18 segundos estão disponíveis em [alta qualidade](videos/Dielo-Gelatos-3D.mp4) e em [versão para a web](videos/Dielo-Gelatos-Web.mp4).

## Documentação

Leia [LEVANTAMENTO.md](LEVANTAMENTO.md) para conhecer os fluxos atuais, divergências entre páginas e a sequência sugerida para o protótipo. Consulte [DIRECAO-3D.md](DIRECAO-3D.md) para os planos de câmera e os materiais por linha.

| Arquivo | Uso |
| --- | --- |
| [Páginas](dados/paginas.json) | Blocos em ordem, títulos selecionados, botões, contadores e arquivos locais |
| [Navegação](dados/navegacao.csv) | Rótulo e destino dos links por página, sem repetir o mesmo destino dentro da rota |
| [Catálogo](dados/catalogo.json) e [planilha](dados/produtos.csv) | Entradas agrupadas por linha, cores, embalagens, partículas, fichas e links originais de alta resolução |
| [Sabores de 5 L](dados/sabores-5l.csv) | 22 nomes transcritos da ficha coletiva |
| [Artigos](dados/blog.csv) e [dados do blog](dados/blog.json) | 28 títulos com data, tema, URL, resumo editorial e sugestão de navegação |
| [Formulários](dados/formularios.json) | Campos, tipos, opções disponíveis e páginas de ocorrência, inclusive campos opcionais |
| [Cidades](dados/cidades.csv) e [localizador](dados/lojas.js) | Contagem por município e base de pesquisa comercial em ordem de UF, cidade, nome, endereço e coordenadas |
| [Mídias](dados/midias.csv) | Origem, destino local quando disponível e páginas de uso. Inclui referências aos dois vídeos de abertura e ao vídeo institucional |
| [Imagens](midia/) | 916 cópias de consulta em WebP |
| [ideias.js](ideias.js) | Direção de movimento e materiais necessários por categoria |
| [dados/site.js](dados/site.js) | Dados do visualizador em formato compatível com abertura local sem servidor |

Os CSVs usam UTF-8 com BOM e ponto e vírgula. O arquivo de lojas conserva os dados comerciais publicados no localizador e omite os códigos internos e telefones individuais. O arquivo de formulários descreve a marcação visível, sem afirmar quais regras o servidor aplica.

## Limites da captura

A navegação foi reconstruída para consulta interna. Os nomes e os vínculos do catálogo foram mantidos, inclusive as grafias do site. As páginas institucionais, os artigos e a política têm sínteses e links para os originais. A consulta não reproduz o código do servidor, as integrações, as sessões, envios de dados, a reprodução de vídeos nem a aparência exata da página ao vivo. Downloads em alta, filmes, rotas externas e páginas oficiais precisam de conexão. As fichas são imagens de referência, sujeitas à revisão dos rótulos atuais.

Imagens, identidade e produtos pertencem aos respectivos titulares. Antes de publicar um projeto, confirmar com a Diêlo o uso das artes, das embalagens, dos dados comerciais e das campanhas. A fonte local Fredoka está acompanhada da [licença OFL](OFL.txt).
