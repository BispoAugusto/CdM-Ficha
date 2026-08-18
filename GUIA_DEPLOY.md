# Guia de Publicação — Sistema RPG (Web App)

Este guia leva seu projeto do zero até publicado na internet, com login por e-mail, salas, papéis de mestre/jogador e até 10 fichas por conta — **100% de graça**, usando **Supabase** (banco de dados + autenticação) e **Vercel** (hospedagem).

## Por que essa combinação

Pesquisei as opções atuais antes de montar o guia. Para o seu caso (site estático + necessidade de contas de usuário, banco de dados e permissões), a combinação mais eficiente é:

- **Vercel** — hospedagem gratuita para sempre em projetos pessoais (plano Hobby), com deploy automático direto do GitHub, HTTPS de graça, e 100GB de tráfego por mês. Não cobra nada além disso a menos que você ultrapasse limites generosos.
- **Supabase** — Postgres de verdade (não um banquinho brinquedo), com autenticação por e-mail pronta, e um sistema de permissões (Row Level Security) que já resolve "mestre vê tudo, jogador só vê o próprio" sem você escrever um servidor.

Com essa combinação, **você não precisa programar nenhum backend**: o navegador do jogador fala direto com o Supabase, e as regras de segurança ficam configuradas no banco. O Vercel só serve os arquivos HTML/CSS/JS, como um site estático comum.

Não usei Firebase por já ter o projeto todo pensado em SQL/relacional (mais natural pra esse tipo de dado), e o Supabase tem um editor SQL simples que facilita ajustes futuros.

---

## Passo 1 — Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta (dá pra usar login do GitHub).
2. Clique em **New Project**.
3. Escolha um nome (ex: `sistema-rpg`), uma senha forte para o banco (guarde essa senha em algum lugar seguro — você não vai precisar dela no dia a dia, mas é bom ter) e a região mais próxima de você (ex: South America - São Paulo).
4. Clique em **Create new project** e espere 1-2 minutos enquanto ele é provisionado.

## Passo 2 — Rodar o script do banco de dados

1. No painel do seu projeto Supabase, vá em **SQL Editor** (ícone no menu lateral esquerdo).
2. Clique em **New query**.
3. Abra o arquivo `supabase-schema.sql` (está no zip que te entreguei), copie **todo o conteúdo** e cole no editor.
4. Clique em **Run** (ou Ctrl+Enter).
5. Deve aparecer "Success. No rows returned" — isso significa que todas as tabelas, permissões e gatilhos foram criados corretamente.

Se aparecer algum erro, o mais provável é ter rodado o script duas vezes (nesse caso, pode ignorar erros de "already exists").

## Passo 3 — Habilitar login por e-mail

1. No painel, vá em **Authentication > Providers**.
2. Confirme que **Email** está com o toggle ativado (geralmente já vem ativado por padrão).
3. Vá em **Authentication > URL Configuration**.
4. Por enquanto, deixe como está — você vai voltar aqui no Passo 6, depois de saber a URL do seu site no Vercel.

## Passo 4 — Pegar as chaves de API

1. Vá em **Project Settings** (ícone de engrenagem) **> API**.
2. Você vai ver dois valores importantes:
   - **Project URL** (algo como `https://xxxxxxxxxxx.supabase.co`)
   - **anon public** key (uma chave longa, começando com `eyJ...`)
3. Copie os dois — vamos usar no próximo passo.

> A "anon key" é segura para expor no código do site (inclusive no GitHub público). Ela é feita pra ser pública — quem te protege de verdade são as regras de Row Level Security que já configuramos no banco.

## Passo 5 — Configurar as chaves no projeto

1. Descompacte o zip do projeto que te entreguei.
2. Abra o arquivo `js/supabaseClient.js` num editor de texto (Bloco de Notas serve, mas recomendo o [VS Code](https://code.visualstudio.com/), é de graça).
3. Substitua:
   ```js
   const SUPABASE_URL = "COLE_AQUI_A_URL_DO_SEU_PROJETO_SUPABASE";
   const SUPABASE_ANON_KEY = "COLE_AQUI_A_ANON_KEY_DO_SEU_PROJETO_SUPABASE";
   ```
   pelos valores reais que você copiou no Passo 4. Fica assim (exemplo):
   ```js
   const SUPABASE_URL = "https://xxxxxxxxxxx.supabase.co";
   const SUPABASE_ANON_KEY = "eyJhbGciOiJI...(sua chave completa)...";
   ```
4. Salve o arquivo.

## Passo 6 — Colocar o projeto no GitHub

O Vercel publica automaticamente a partir de um repositório do GitHub, então:

1. Crie uma conta em [github.com](https://github.com) se ainda não tiver.
2. Clique em **New repository** (botão verde, ou o "+" no canto superior direito > New repository).
3. Dê um nome (ex: `sistema-rpg-web`), deixe como **Private** se preferir (não precisa ser público), e clique em **Create repository**.
4. Na página do repositório recém-criado, clique em **uploading an existing file** (ou "Add file > Upload files").
5. Arraste **todos os arquivos e pastas** do projeto descompactado (index.html, dashboard.html, sala.html, ficha.html, supabase-schema.sql, e as pastas `css/` e `js/` inteiras) para dentro da área de upload.
6. Role para baixo, escreva uma mensagem tipo "Primeira versão" e clique em **Commit changes**.

> Alternativa para quem já usa Git: `git init`, `git add .`, `git commit -m "primeira versão"`, `git remote add origin <url-do-repositorio>`, `git push -u origin main`.

## Passo 7 — Publicar no Vercel

1. Acesse [vercel.com](https://vercel.com) e crie uma conta usando **login do GitHub** (mais simples, já conecta tudo).
2. Clique em **Add New... > Project**.
3. Selecione o repositório que você acabou de criar (`sistema-rpg-web`) na lista e clique em **Import**.
4. O Vercel vai detectar que é um projeto estático (sem framework) — não precisa mudar nenhuma configuração. Só clique em **Deploy**.
5. Espere 30-60 segundos. Ao final, o Vercel te dá uma URL tipo `https://sistema-rpg-web.vercel.app` — esse já é o seu site no ar!

## Passo 8 — Conectar a URL final ao Supabase (importante!)

Volte no Supabase para autorizar essa URL a fazer login:

1. No painel do Supabase, vá em **Authentication > URL Configuration**.
2. Em **Site URL**, cole a URL que o Vercel te deu (ex: `https://sistema-rpg-web.vercel.app`).
3. Em **Redirect URLs**, adicione a mesma URL seguida de `/dashboard.html` (ex: `https://sistema-rpg-web.vercel.app/dashboard.html`) — é para onde o link de login por e-mail redireciona depois de confirmado.
4. Clique em **Save**.

Sem esse passo, o link de login por e-mail funciona mas redireciona para o lugar errado.

## Passo 9 — Testar

1. Acesse a URL do seu site.
2. Digite um e-mail seu e clique em **Enviar link de acesso**.
3. Abra seu e-mail, ache a mensagem do Supabase (confira o spam) e clique no link.
4. Você deve cair direto no Dashboard, já logado.
5. Crie uma sala, crie uma ficha, edite algo e clique em **Salvar na Nuvem**.
6. Atualize a página (F5) — se os dados continuarem lá, está tudo funcionando.

---

## Como funciona o dia a dia depois de publicado

- Toda vez que você (ou alguém com acesso ao repositório) subir uma alteração no GitHub, o Vercel **publica automaticamente** a nova versão em menos de um minuto. Não precisa reconfigurar nada.
- Para editar o sistema (regras, novas habilidades, etc.), edite os arquivos localmente e suba de novo pro GitHub (ou edite direto pela interface web do GitHub, em projetos pequenos isso funciona bem).
- Para ver quantos usuários/fichas existem, ou mexer diretamente nos dados, use o **Table Editor** do Supabase (painel lateral).

## Limites do plano gratuito (o que saber)

- **Vercel Hobby**: gratuito para sempre em projetos não-comerciais, 100GB de tráfego/mês — mais do que suficiente para um grupo de RPG, mesmo vários grupos.
- **Supabase Free**: banco de até 500MB, autenticação incluída, e o projeto **pausa automaticamente após 7 dias sem uso** (ele "acorda" sozinho na próxima visita, só demora alguns segundos a mais no primeiro acesso depois de um tempo parado). Para uma mesa de RPG ativa isso não costuma ser problema.
- Se um dia crescer muito (múltiplos grupos grandes, uso comercial), ambos os serviços têm planos pagos bem econômicos — mas para o seu uso atual, o gratuito é suficiente.

## Próximos passos possíveis (não incluídos agora, pra manter o escopo controlado)

- Expulsar/promover membros de uma sala pela interface (hoje só dá pra entrar e sair).
- Página de "perfil" para o jogador trocar de e-mail ou apagar a conta.
- Notificações quando o mestre atualiza algo.
- Domínio próprio (ex: `meurpg.com` em vez de `.vercel.app`) — o Vercel permite conectar domínios próprios de graça, só precisa comprar o domínio em algum registrador (isso sim é pago, geralmente uns R$40-60/ano).
