# Módulo de Afiliados

Este módulo é responsável por gerenciar todo o ciclo de vida e as operações relacionadas ao programa de afiliados da plataforma Golden Tiger 777. Ele permite que jogadores se tornem parceiros, indiquem novos usuários e recebam comissões com base no desempenho de seus indicados.

---

## Tabela de Conteúdos

- [Core Concepts](#core-concepts)
  - [Registro de Afiliado](#1-registro-de-afiliado)
  - [Sistema de Indicação](#2-sistema-de-indicação)
  - [Cálculo de Comissão (NGR)](#3-cálculo-de-comissão-ngr)
- [Funcionalidades](#funcionalidades)
  - [Endpoints da API](#endpoints-da-api)
  - [Processos Automatizados (Cron Jobs)](#processos-automatizados-cron-jobs)
- [Estrutura do Módulo](#estrutura-do-módulo)
- [Modelos de Banco de Dados](#modelos-de-banco-de-dados)
- [Como se Integra](#como-se-integra)

---

## Core Concepts

### 1. Registro de Afiliado

Qualquer usuário autenticado na plataforma pode se tornar um afiliado. Ao fazer a requisição no endpoint apropriado, o sistema:
1.  Verifica se o usuário já possui um perfil de afiliado para evitar duplicidade.
2.  Cria um novo registro na tabela `Affiliate`.
3.  Gera um `referralCode` (código de referência) único e legível, baseado no e-mail do usuário (ex: `JOGADOR777A1B2`).

### 2. Sistema de Indicação

Quando um novo jogador se registra na plataforma (`POST /users`), ele pode fornecer opcionalmente um `referralCode`.
- Se o código for válido, o novo usuário é permanentemente associado ao afiliado correspondente através do campo `referredById` na tabela `User`.

### 3. Cálculo de Comissão (NGR)

A comissão é a principal recompensa para o afiliado. Ela não é calculada sobre o total de apostas, mas sim sobre a **Receita Líquida de Jogo (Net Gaming Revenue - NGR)**, que é uma métrica mais justa e padrão da indústria.

A fórmula implementada é:

```
NGR = (Apostas com Dinheiro Real - Prêmios Pagos) - Custo dos Bônus Concedidos
```

-   **Apostas com Dinheiro Real**: Apenas as apostas feitas com o saldo real dos jogadores indicados entram no cálculo.
-   **Prêmios Pagos**: O total de ganhos pagos a esses jogadores.
-   **Custo dos Bônus**: O valor total de bônus que a plataforma concedeu a esses jogadores no período.

A comissão final é uma porcentagem (`commissionRate`) deste NGR. Se o NGR for negativo em um período, a comissão será zero.

---

## Funcionalidades

### Endpoints da API

O módulo expõe os seguintes endpoints, documentados no Swagger em `/api`:

`POST /affiliates/register`
- **Propósito**: Permite que o usuário autenticado se registre como um afiliado.
- **Autenticação**: Requer JWT de usuário (`CLIENT`).
- **Resultado**: Cria um perfil de afiliado e retorna seus detalhes, incluindo o `referralCode`.

`POST /affiliates/admin/calculate-commissions`
- **Propósito**: Endpoint administrativo para disparar manualmente o cálculo de comissões para um período específico.
- **Autenticação**: Requer JWT de administrador (`ADMIN`).
- **Corpo da Requisição**:
  ```json
  {
    "startDate": "2025-07-01T00:00:00.000Z",
    "endDate": "2025-08-01T00:00:00.000Z"
  }
  ```
- **Comportamento**: A requisição retorna uma resposta imediata de sucesso, e o cálculo é executado em background. O progresso e os resultados podem ser acompanhados pelos logs do sistema.

### Processos Automatizados (Cron Jobs)

- **Cálculo Mensal de Comissões**:
  - **O que faz**: Executa o `CalculateCommissionsUseCase` para calcular e salvar os relatórios de comissão de todos os afiliados.
  - **Quando roda**: Automaticamente às 00:05 do primeiro dia de cada mês, calculando as comissões do mês anterior completo.
  - **Configuração Cron**: `'5 0 1 * *'`

---

## Estrutura do Módulo

O módulo segue os princípios de Clean Architecture:

- `application/`: Contém os casos de uso (`use-cases`) e os agendadores (`schedulers`).
- `domain/`: Define as interfaces de repositório (`.interface.ts`).
- `infrastructure/`: Implementa os repositórios que interagem com o Prisma.
- `presentation/`: Contém os `controllers` e `DTOs` para as requisições HTTP.

---

## Modelos de Banco de Dados

- **`Affiliate`**: Armazena os dados do perfil do afiliado, como `userId`, `referralCode` e `commissionRate`.
- **`CommissionReport`**: Funciona como um livro-razão para as comissões. Cada registro representa o cálculo de um afiliado para um período específico, detalhando todos os componentes do NGR e a comissão final ganha.

---

## Como se Integra

- **`UsersModule`**:
  - O `CreateUserUseCase` depende do `IAffiliateRepository` para validar o `referralCode` durante o registro de um novo jogador.
  - O `AffiliatesModule` depende do `IUserRepository` para validar a existência de um usuário ao criar um perfil de afiliado.
  - Essa interdependência cria uma **dependência circular**, que é resolvida usando `forwardRef()` em ambos os módulos (`users.module.ts` e `affiliates.module.ts`).

- **`ScheduleModule`**: O `AppModule` inicializa o `ScheduleModule.forRoot()` para permitir que o `CommissionScheduler` funcione.