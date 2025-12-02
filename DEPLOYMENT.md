# Guia de Implantação em Servidor de Produção

Este documento detalha o processo passo a passo para configurar um servidor Linux (Ubuntu 22.04 LTS) do zero e implantar a aplicação Golden Tiger 777 em um ambiente de produção seguro e robusto.

---

## Tabela de Conteúdos

- [Pré-requisitos](#pré-requisitos)
- [Passo 1: Preparação do Servidor](#passo-1-preparação-do-servidor)
- [Passo 2: Implantação do Código da Aplicação](#passo-2-implantação-do-código-da-aplicação)
- [Passo 3: Configuração das Variáveis de Ambiente](#passo-3-configuração-das-variáveis-de-ambiente)
- [Passo 4: Automação do Deploy com GitHub Actions](#passo-4-automação-do-deploy-com-github-actions)
- [Passo 5: Configuração do Reverse Proxy com Nginx](#passo-5-configuração-do-reverse-proxy-com-nginx)
- [Passo 6: Habilitando HTTPS com Let's Encrypt](#passo-6-habilitando-https-com-lets-encrypt)
- [Passo 7: Manutenção e Atualizações](#passo-7-manutenção-e-atualizações)

---

## Visão Geral dos Comandos

Com a refatoração para separar os ambientes, os comandos para iniciar a aplicação são:

### Ambiente de Desenvolvimento

Graças ao uso do arquivo `docker-compose.override.yml`, o Docker assume o ambiente de desenvolvimento por padrão.

```sh
docker-compose up --build
```

### Ambiente de Produção

Para produção, especificamos os arquivos de configuração para garantir que apenas o código otimizado e os serviços essenciais sejam iniciados. Este é o comando utilizado nos passos a seguir neste guia.

```sh
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

---

## Pré-requisitos

- Um servidor com **Ubuntu 22.04 LTS** recém-instalado.
- Acesso **SSH** ao servidor.
- Um **nome de domínio** (ex: `goldentiger.bet`) com o registro DNS do tipo `A` apontando para o endereço IP público do servidor.

---

## Passo 1: Preparação do Servidor

Instalação de todo o software necessário: Git, Docker e Docker Compose.

1.  **Acesse seu servidor via SSH.**

2.  **Atualize os pacotes do sistema:**
    ```sh
    sudo apt update && sudo apt upgrade -y
    ```

3.  **Instale o Git, Docker e Docker Compose:**
    ```sh
    sudo apt install -y git docker.io docker-compose
    ```

4.  **Inicie e habilite o serviço do Docker para iniciar com o sistema:**
    ```sh
    sudo systemctl start docker
    sudo systemctl enable docker
    ```

5.  **(Recomendado) Adicione seu usuário ao grupo do Docker** para não precisar usar `sudo` para cada comando Docker.
    ```sh
    sudo usermod -aG docker $USER
    ```
    > **Atenção:** Você precisará sair e entrar novamente no servidor (reabrir a sessão SSH) para que esta alteração tenha efeito.

---

## Passo 1.5: (Opcional, mas Recomendado) Configuração do Firewall

Mesmo que o acesso seja apenas pela rede interna, é uma boa prática de segurança configurar um firewall para garantir que apenas os serviços necessários (SSH e o servidor web) estejam acessíveis. Usaremos o `ufw` (Uncomplicated Firewall).

1.  **Permita o tráfego SSH (MUITO IMPORTANTE):**
    > **Aviso:** Se você não permitir o tráfego SSH antes de ativar o firewall, **você perderá o acesso ao seu servidor.**
    ```sh
    sudo ufw allow OpenSSH
    ```

2.  **Permita o tráfego para o Nginx:**
    Isso permitirá o tráfego nas portas 80 (HTTP) e 443 (HTTPS).
    ```sh
    sudo ufw allow 'Nginx Full'
    ```

3.  **Ative o firewall:**
    ```sh
    sudo ufw enable
    ```
    Pressione `y` e Enter para confirmar. Agora, apenas as portas 22, 80 e 443 estarão abertas para a rede. As portas do banco de dados e do Redis estarão bloqueadas do exterior, mas os contêineres Docker continuarão a se comunicar normalmente entre si.

---

## Passo 2: Implantação do Código da Aplicação

1.  **Clone seu repositório Git para o servidor:**
    ```sh
    # Navegue para o seu diretório home
    cd ~
    # Clone o projeto
    git clone <URL_DO_SEU_REPOSITORIO_GIT> golden-tiger-777-backend
    ```

2.  **Entre no diretório do projeto:**
    ```sh
    cd golden-tiger-777-backend
    ```

---

## Passo 3: Configuração das Variáveis de Ambiente

Crie o arquivo `.env` diretamente no servidor para armazenar as credenciais de produção.

1.  **Crie e edite o arquivo `.env`:**
    ```sh
    nano .env
    ```

2.  **Cole o conteúdo abaixo e preencha com seus valores de produção.**
    > **Importante:** Use senhas fortes e gere uma nova `JWT_SECRET` longa e aleatória.

    ```ini
    # --- Configurações da Aplicação ---
    APP_NAME="Golden Tiger 777"
    APP_PORT=3000
    NODE_ENV=production
    BASE_URL=https://seu_dominio.com
    FRONTEND_URL=https://app.seu_dominio.com # Pode ser uma lista separada por vírgulas: https://app.seu_dominio.com,https://admin.seu_dominio.com

    # --- Segurança ---
    JWT_SECRET="SUA_CHAVE_JWT_SUPER_SECRETA_E_LONGA_GERADA_AQUI"

    # --- Banco de Dados (PostgreSQL) ---
    DB_HOST=db
    DB_PORT=5432
    DB_USER=docker
    DB_PASS=docker
    DB_NAME=golden_tiger_db
    DB_SCHEMA=public

    # --- Redis ---
    REDIS_HOST=redis

    # --- E-mail (SMTP de Produção) ---
    # Configure com um serviço de e-mail real (ex: Amazon SES, SendGrid)
    MAIL_HOST=smtp.seu-provedor.com
    MAIL_PORT=587
    MAIL_USER=seu-usuario-smtp
    MAIL_PASS=sua-senha-smtp
    MAIL_FROM="Golden Tiger 777 <nao-responda@goldentiger.bet>"

    # --- Docker ---
    CONTAINER_NAME=goldentiger
    ```

---

## Passo 4: Automação do Deploy com GitHub Actions

Para automatizar o processo de deploy, utilizamos o GitHub Actions com um runner auto-hospedado no próprio servidor.

1.  **Configure o Runner:** Siga as instruções na seção **Settings > Actions > Runners** do seu repositório GitHub para instalar e configurar o runner como um serviço no servidor.
2.  **Configure os Secrets:** Adicione o conteúdo do seu arquivo `.env` de produção como um "Action Secret" chamado `ENV_PRODUCTION_FILE`.
3.  **Deploy Automático:** Com o workflow `.github/workflows/deploy.yml` configurado, qualquer `push` para a branch `main` irá automaticamente acionar o processo de build, migração e deploy no servidor.

4.  **Verifique se os contêineres estão rodando após o primeiro deploy:**
    ```sh
    docker ps
    ```
    Você deve ver os contêineres `app`, `db` e `redis` com o status "Up".

4.  **(MUITO IMPORTANTE) Configure uma Estratégia de Backup para o Banco de Dados:**
    > **Aviso:** Rodar um banco de dados em produção dentro de um contêiner Docker significa que **você é 100% responsável pelos backups**. A perda de dados pode ser catastrófica.

    - **Estratégia Mínima:** Crie um script que use `pg_dump` para fazer um backup diário do banco de dados e salve o arquivo de backup em um local seguro e externo (ex: um bucket S3, Google Drive, outro servidor).
    - **Exemplo de Comando de Backup:**
      ```sh
      # Este comando, executado no host, despeja o banco de dados em um arquivo .sql
      docker-compose -f docker-compose.yml -f docker-compose.prod.yml exec -T db pg_dump -U docker -d golden_tiger_db > backup_$(date +%Y-%m-%d).sql
      ```
    - **Automatize este processo** usando um `cron job` no servidor host.
    - **Teste suas restaurações periodicamente** para garantir que os backups são válidos.

---

## Passo 5: Configuração do Reverse Proxy com Nginx

O Nginx atuará como uma camada de frente, gerenciando o tráfego e o SSL.

1.  **Instale o Nginx:**
    ```sh
    sudo apt install -y nginx
    ```

2.  **Crie um arquivo de configuração para seu site:**
    ```sh
    sudo nano /etc/nginx/sites-available/goldentiger.bet
    ```

3.  **Cole a seguinte configuração, substituindo `seu_dominio.com` pelo seu domínio real:**
    ```nginx
    server {
        listen 80;
        server_name seu_dominio.com www.seu_dominio.com;

        location / {
            proxy_pass http://127.0.0.1:3000; # A porta deve ser a mesma que APP_PORT
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
        }
    }
    ```

4.  **Ative a configuração criando um link simbólico:**
    ```sh
    sudo ln -s /etc/nginx/sites-available/goldentiger.bet /etc/nginx/sites-enabled/
    ```

5.  **Teste a configuração do Nginx e reinicie o serviço:**
    ```sh
    sudo nginx -t
    sudo systemctl restart nginx
    ```

---

## Passo 6: Habilitando HTTPS com Let's Encrypt

1.  **Instale o Certbot, a ferramenta do Let's Encrypt:**
    ```sh
    sudo apt install -y certbot python3-certbot-nginx
    ```

2.  **Obtenha e instale o certificado SSL:**
    O Certbot irá detectar sua configuração do Nginx e reconfigurá-la automaticamente para usar HTTPS.
    ```sh
    sudo certbot --nginx -d seu_dominio.com -d www.seu_dominio.com
    ```
    Siga as instruções na tela. Recomenda-se escolher a opção de redirecionar todo o tráfego HTTP para HTTPS.

---

## Passo 7: Manutenção e Atualizações

O processo de atualização agora é totalmente automatizado. Para implantar uma nova versão da sua aplicação, basta fazer o push das suas alterações para a branch `main` do seu repositório Git.

```sh
git push origin main
```

O GitHub Actions cuidará de todo o resto. Você pode acompanhar o progresso do deploy na aba "Actions" do seu repositório.

---

## Anexo: Gerenciando e Inspecionando Volumes Docker

Os dados do banco de dados e do Redis são armazenados em **volumes nomeados**, que são gerenciados pelo Docker e persistem mesmo que os contêineres sejam removidos. Embora você não deva editar os arquivos nesses volumes diretamente, pode ser útil inspecioná-los.

### 1. Listar todos os volumes

Para ver todos os volumes gerenciados pelo Docker no seu servidor, use o comando:

```sh
docker volume ls
```

A saída será semelhante a esta, mostrando os volumes criados para o seu projeto:
```
DRIVER    VOLUME NAME
local     goldentiger_postgres_data
local     goldentiger_redis_data
```

### 2. Inspecionar um volume específico

Para obter detalhes sobre um volume, incluindo seu local exato no sistema de arquivos do servidor (o "Mountpoint"), use o comando `inspect`:

```sh
docker volume inspect goldentiger_postgres_data
```

Este comando mostrará um JSON com informações detalhadas. O campo `Mountpoint` revela o caminho real onde os dados estão armazenados.

> **Aviso:** Use esta informação apenas para fins de verificação. Nunca modifique os arquivos diretamente no `Mountpoint`, pois isso pode corromper seus dados.