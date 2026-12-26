# NSP Queijos

Site de uma distribuidora de queijos de São Paulo que vende para restaurantes, pizzarias, hamburguerias e hotéis.

**[Ver no ar](https://emanon2u.github.io/site-nsp-queijos/)**

![Prévia do site: O queijo da sua cozinha, entregue todo dia](assets/img/og.png)

> Prévia em aprovação. Os buscadores estão bloqueados até a versão final.

## O que tem

- Catálogo com 12 queijos e busca por nome ou uso
- Lista de pedido com quantidades, guardada no navegador, que vira mensagem pronta no WhatsApp
- Formulário de cotação
- Clientes em uma faixa que anda sozinha e também se arrasta
- Layout para celular e computador, testado de 320 a 1920 px
- Animações que param quando o sistema pede menos movimento

## Tecnologia

HTML, CSS e JavaScript puros, sem dependências nem etapa de build. Fontes Poppins e Inter servidas pelo próprio site.

```
index.html       conteúdo
css/styles.css   aparência
js/main.js       interações
js/config.js     WhatsApp, e-mail, horário, endereço e pedido mínimo
assets/          fontes e imagens
```

Para ver no computador, sirva a pasta com `python -m http.server` e abra `http://localhost:8000`.

## Direitos

Textos, logotipos, marcas e fotos de produtos pertencem aos seus donos. A foto do topo é do banco Freepik, usada sob a licença do banco, e a foto da seção "A NSP" foi gerada por IA. Nada aqui pode ser reutilizado sem autorização.
