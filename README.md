# Golden Tiger 777 - Backend do Cassino

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-3982CE?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)

Backend robusto e escalável para uma plataforma de cassino online, construído com NestJS e Prisma. O projeto inicializa com um jogo de caça-níquel ("Fortune Tiger") e é arquitetado para suportar múltiplos tipos de jogos no futuro.

---

## Tabela de Conteúdos

- [Golden Tiger 777 - Backend do Cassino](#golden-tiger-777---backend-do-cassino)
  - [Tabela de Conteúdos](#tabela-de-conteúdos)
  - [Sobre o Projeto](#sobre-o-projeto)
  - [Principais Funcionalidades](#principais-funcionalidades)
  - [Tech Stack](#tech-stack)
  - [Começando](#começando)
    - [Pré-requisitos](#pré-requisitos)
    - [Instalação](#instalação)
  - [Scripts Disponíveis](#scripts-disponíveis)
  - [Estrutura do Projeto](#estrutura-do-projeto)
  - [Documentação da API](#documentação-da-api)
  - [Contribuindo](#contribuindo)
- [Golden Tiger 777 - Backend](#golden-tiger-777---backend)
  - [Ferramentas de Linha de Comando (CLI)](#ferramentas-de-linha-de-comando-cli)
    - [1. Simulação de Jogo (`simulate:slot`)](#1-simulação-de-jogo-simulateslot)
      - [**Como usar:**](#como-usar)
      - [**Opções:**](#opções)
      - [**Exemplo de Utilização:**](#exemplo-de-utilização)
    - [2. Otimizador de RTP (`tune:rtp`)](#2-otimizador-de-rtp-tunertp)
      - [**Como usar:**](#como-usar-1)
      - [**Opções:**](#opções-1)
      - [**Exemplos de Utilização:**](#exemplos-de-utilização)

---

## Sobre o Projeto

Este repositório contém o código-fonte do backend para a plataforma de cassino "Golden Tiger 777". A aplicação é desenvolvida seguindo os princípios de Clean Architecture, separando as responsabilidades em camadas de Domínio, Aplicação e Infraestrutura. O objetivo é criar uma base sólida, segura e de fácil manutenção, que possa crescer para acomodar novos jogos e funcionalidades complexas.

## Principais Funcionalidades

-   **Autenticação e Autorização**: Sistema completo com JWT e controle de acesso baseado em Roles (Admin, Cliente).
-   **Gestão de Usuários**: CRUD completo para administração de jogadores.
-   **Carteira Digital e Transações**: Lógica de carteira com precisão monetária (Decimal) e um livro-razão (Ledger) para todas as transações (Apostas, Ganhos, Depósitos).
-   **Motor de Jogo Escalável**: Utiliza o Padrão de Projeto **Strategy** para permitir a adição de novos jogos (Crash, Roleta, etc.) sem alterar a lógica central.
-   **Gestão de Jogos**: Endpoints de administração para criar e atualizar jogos, incluindo a capacidade de ajustar dinamicamente a configuração (RTP, volatilidade) de cada jogo.
-   **Ferramentas de Simulação e Otimização (CLI)**: Comandos poderosos para simular milhões de giros, validar a matemática do jogo (RTP, Hit Rate) e até mesmo ajustar automaticamente a configuração para atingir um RTP alvo. [Veja os detalhes](#ferramentas-de-linha-de-comando-cli).
-   **Documentação de API Automatizada**: Geração automática de documentação interativa com Swagger (OpenAPI).

## Tech Stack

-   **Framework**: [NestJS](https://nestjs.com/)
-   **ORM**: [Prisma](https://www.prisma.io/)
-   **Banco de Dados**: [PostgreSQL](https://www.postgresql.org/)
-   **Autenticação**: [Passport.js](http://www.passportjs.org/) (Estratégia JWT)
-   **Validação**: `class-validator` e `class-transformer`
-   **Filas (Jobs)**: Bull para processamento assíncrono (ex: envio de notificações).
-   **Cache**: `@nestjs/cache-manager` para otimização de performance.
-   **Linguagem**: TypeScript

## Começando

Siga estas instruções para configurar e executar o projeto em seu ambiente de desenvolvimento local.

### Pré-requisitos

-   Node.js (versão 22.x ou superior)
-   Docker e Docker Compose

### Instalação

1.  **Clone o repositório:**
    ```sh
    git clone https://github.com/seu-usuario/golden-tiger-777-backend.git
    cd golden-tiger-777-backend
    ```

2.  **Instale as dependências:**
    ```sh
    npm install
    ```

3.  **Configure as variáveis de ambiente:**
    Crie uma cópia do arquivo `.env.example` e renomeie para `.env`.
    ```sh
    cp .env.example .env
    ```
    Preencha as variáveis no arquivo `.env` com suas credenciais.
    ```ini
    # Exemplo de .env
    DATABASE_URL="postgresql://docker:docker@localhost:5432/golden_tiger_db?schema=public"
    JWT_SECRET="SUA_CHAVE_SECRETA_SUPER_FORTE"
    REDIS_HOST="localhost"
    ```

4.  **Inicie os serviços (Banco de Dados e Redis) com Docker:**
    ```sh
    docker-compose up -d
    ```

5.  **Execute as migrações do Prisma:**
    Este comando irá criar as tabelas no banco de dados com base no `schema.prisma`.
    ```sh
    npx prisma migrate dev
    ```

6.  **Execute o seeder para popular o banco de dados:**
    Este comando irá criar as roles padrão (ADMIN, CLIENT) e o jogo "Fortune Tiger".
    ```sh
    npx prisma db seed
    ```

7.  **Inicie a aplicação:**
    ```sh
    npm run start:dev
    ```

A aplicação estará rodando em `http://localhost:3000`.

## Scripts Disponíveis

-   `npm run start:dev`: Inicia a aplicação em modo de desenvolvimento com hot-reload.
-   `npm run build`: Compila o projeto TypeScript para JavaScript.
-   `npm run format`: Formata todo o código usando o Prettier.
-   `npm run lint`: Executa o ESLint para encontrar e corrigir problemas no código.
-   `npm run test`: Executa todos os testes unitários com Jest.
-   `npm run doc`: Gera a documentação do Compodoc e a serve em `http://localhost:8080`.
-   `npm run simulate:slot`: Executa a ferramenta de simulação de jogo.
-   `npm run tune:rtp`: Executa a ferramenta de otimização de RTP.

## Estrutura do Projeto

O projeto segue uma arquitetura modular e em camadas para promover a separação de conceitos.

```
src
├── modules/            # Módulos de negócio (Users, Games, Auth, etc.)
│   ├── users/
│   │   ├── application/  # Casos de uso e serviços
│   │   ├── domain/       # Entidades e interfaces de repositório
│   │   ├── infrastructure/ # Implementações de repositórios
│   │   └── presentation/   # Controllers e DTOs
│   └── ...
├── shared/             # Módulos e utilitários compartilhados (Notificações, Comandos)
├── infrastructure/     # Configurações de infraestrutura (Prisma, Cache)
├── main.ts             # Ponto de entrada principal da aplicação
└── cli.ts              # Ponto de entrada para os comandos de CLI
```

## Documentação da API

Com a aplicação em execução, a documentação completa e interativa da API, gerada pelo Swagger, está disponível em:

**http://localhost:3000/api**

Lá você pode visualizar todos os endpoints, seus DTOs e testá-los diretamente.

## Contribuindo

As contribuições são bem-vindas! Para manter a qualidade e a consistência do código, por favor, siga estas diretrizes:

1.  **Crie uma branch** para sua feature ou correção (`git checkout -b feature/nova-feature`).
2.  **Desenvolva sua feature** e adicione testes unitários.
3.  **Garanta que todos os testes passem** (`npm test`).
4.  **Formate e linte seu código** (`npm run format` e `npm run lint`).
5.  **Faça o commit de suas alterações**. O projeto utiliza **Conventional Commits**. Um hook de pré-commit (`commitlint`) irá validar sua mensagem.
    -   **Exemplos de mensagens de commit:**
        -   `feat(auth): adiciona rota de refresh token`
        -   `fix(game-engine): corrige cálculo de prêmio em paylines`
        -   `docs(readme): atualiza guia de instalação`
6.  **Abra um Pull Request** para a branch `main`.

---

# Golden Tiger 777 - Backend

Este é o backend para a plataforma de jogos Golden Tiger 777, construído com NestJS. Ele gerencia toda a lógica de usuários, autenticação, carteiras e, o mais importante, o motor dos jogos.

## Ferramentas de Linha de Comando (CLI)

O projeto inclui ferramentas de linha de comando para auxiliar no desenvolvimento, balanceamento e teste dos jogos. Elas são executadas usando `npm run <nome-do-comando>`.

---

### 1. Simulação de Jogo (`simulate:slot`)

Este comando roda uma simulação de alta volume em um jogo de slot para calcular com precisão seu RTP (Return to Player) e sua Taxa de Acerto (Hit Rate). É a ferramenta ideal para validar a configuração final de um jogo antes de publicá-lo.

#### **Como usar:**

```sh
npm run simulate:slot -- [opções]
```

#### **Opções:**

| Opção | Alias | Descrição | Padrão |
| :--- | :--- | :--- | :--- |
| `--game` | `-g` | Nome do jogo a ser simulado (do banco de dados). | `Fortune Tiger` |
| `--spins` | `-s` | Número de giros para a simulação. | `1,000,000` |

#### **Exemplo de Utilização:**

```sh
# Roda uma simulação de 5 milhões de giros para o jogo "Fortune Tiger"
npm run simulate:slot -- --spins=5000000

# Roda uma simulação padrão para um jogo diferente
npm run simulate:slot -- --game="Outro Jogo"
```

---

### 2. Otimizador de RTP (`tune:rtp`)

Esta é uma ferramenta poderosa que ajusta automaticamente a configuração de um jogo (distribuição de símbolos nos rolos) para se aproximar de um RTP alvo que você definir. Ela itera sobre milhares de pequenas "mutações" na configuração para encontrar a que melhor se encaixa no seu objetivo.

#### **Como usar:**

```sh
npm run tune:rtp -- [opções]
```

#### **Opções:**

| Opção | Alias | Descrição | Padrão | Obrigatório |
| :--- | :--- | :--- | :--- | :--- |
| `--target-rtp` | `-t` | O RTP alvo que você deseja alcançar (ex: 96.5). | - | **Sim** |
| `--game` | `-g` | Nome do jogo a ser ajustado. | `Fortune Tiger` | Não |
| `--iterations` | `-i` | Número de tentativas de mutação para encontrar a melhor configuração. | `1000` | Não |
| `--spins` | `-s` | Número de giros por simulação para avaliar o RTP de cada mutação. | `100,000` | Não |

#### **Exemplos de Utilização:**

```sh
# Exemplo básico: encontrar uma configuração para o "Fortune Tiger" com RTP de 96.5%
npm run tune:rtp -- --target-rtp=96.5

# Exemplo avançado: busca mais profunda (5000 iterações) para um RTP de 95%
npm run tune:rtp -- --target-rtp=95 --iterations=5000
```

Feito com ❤️ pela equipe Golden Tiger.
