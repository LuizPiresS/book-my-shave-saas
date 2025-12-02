# Políticas de Bônus e Saque do Golden Tiger 777

Este documento detalha as regras de negócio implementadas no sistema para o gerenciamento de bônus de jogadores e as condições para saque de fundos. O objetivo é criar uma experiência justa para o jogador e, ao mesmo tempo, proteger a sustentabilidade do negócio.

## Filosofia Principal: Bônus "Não-Pegajoso" (Non-Sticky)

Adotamos o modelo de **Bônus Não-Pegajoso** (também conhecido como "Bônus Paraquedas"), que é a prática mais moderna e justa do mercado.

**Como funciona:**
1.  O jogador sempre utiliza seu **saldo real (`realBalance`) primeiro**.
2.  Se ele ganhar usando o saldo real, pode sacar seus ganhos a qualquer momento, **abrindo mão do bônus** que ainda não foi tocado.
3.  O saldo de bônus (`bonusBalance`) só é utilizado quando o saldo real se esgota. A partir deste momento, as regras de bônus (rollover) são ativadas.

---

## 1. A Lógica do Bônus

Quando um bônus é concedido, ele não pode ser sacado diretamente. Ele deve ser "jogado" um determinado número de vezes antes que os ganhos possam ser convertidos em dinheiro real.

### 1.1. Rollover (Requisito de Aposta)

O **Rollover** é a regra central. É um multiplicador que define o valor total que um jogador deve apostar para "liberar" o bônus.

*   **Exemplo:** Um jogador recebe `R$ 50` de bônus com um rollover de `30x`.
*   **Cálculo:** `R$ 50 (bônus) * 30 (rollover) = R$ 1.500`
*   **Resultado:** O jogador precisa fazer um total de **R$ 1.500** em apostas usando o saldo de bônus para cumprir o requisito.

### 1.2. Implementação Técnica

A lógica de bônus é gerenciada principalmente por duas entidades:

*   **Modelo `ActiveBonus`** (`prisma/schema.prisma`): Tabela que armazena o estado de um bônus ativo para um jogador.
    *   `wagerRequirement`: O valor total que precisa ser apostado (ex: 1500.00).
    *   `wageredAmount`: O progresso atual do jogador (quanto ele já apostou).
    *   `status`: O estado do bônus (`ACTIVE`, `COMPLETED`, `FORFEITED`, `EXPIRED`).

*   **Caso de Uso `TrackBonusWagerUseCase`**: Este é o coração do sistema de rollover.
    *   **Onde é chamado?** É invocado pelo `PlayGameUseCase` **toda vez que uma aposta é feita utilizando `bonusBalance`**.
    *   **O que faz?** A cada aposta, ele incrementa o `wageredAmount` no `ActiveBonus` correspondente.

### 1.3. Conclusão do Rollover

Quando `wageredAmount` se torna maior ou igual a `wagerRequirement`:

1.  O `TrackBonusWagerUseCase` é acionado.
2.  Todo o `bonusBalance` restante na carteira do jogador é transferido para o `realBalance`.
3.  O `bonusBalance` é zerado.
4.  O status do `ActiveBonus` é alterado para `COMPLETED`.
5.  Uma transação do tipo `BONUS_CONVERSION` é criada no livro-razão para registrar o evento, garantindo a auditoria.

> **Ponto de Interesse no Código:**
> `src/modules/wallets/application/use-cases/track-bonus-wager/track-bonus-wager.usecase.ts`

---

## 2. A Política de Saque

As regras de saque são projetadas para serem seguras e para interagir de forma inteligente com o sistema de bônus.

### 2.1. Condições Básicas para Saque

1.  O jogador deve ter definido uma **senha de saque** de 6 dígitos.
2.  A senha de saque fornecida na solicitação deve ser válida.
3.  O valor do saque solicitado deve ser **menor ou igual** ao `realBalance` do jogador. O `bonusBalance` nunca é diretamente sacável.

### 2.2. Saque com Bônus Ativo (A Regra de Desistência)

Esta é a implementação da filosofia "Não-Pegajoso" e a regra de negócio mais importante na interação entre saque e bônus.

**A Regra:** Se um jogador solicita um saque **enquanto possui um bônus com status `ACTIVE`**, ele automaticamente **perde (forfeits)** o bônus.

**Fluxo de Execução:**
1.  O jogador chama o endpoint `POST /wallets/me/request-withdrawal`.
2.  O `RequestWithdrawalUseCase` é executado dentro de uma **transação de banco de dados** para garantir a atomicidade.
3.  O sistema verifica as condições básicas (senha, saldo real).
4.  O sistema então verifica se existe um `ActiveBonus` para a carteira do jogador.
5.  **Se um bônus ativo é encontrado:**
    a. O `bonusBalance` da carteira é imediatamente zerado.
    b. O status do `ActiveBonus` é alterado para `FORFEITED`.
    c. Uma transação é registrada para documentar a perda do bônus.
6.  O sistema prossegue com o débito do valor do saque do `realBalance`.
7.  Uma transação de `WITHDRAWAL` é criada.

> **Ponto de Interesse no Código:**
> `src/modules/wallets/application/use-cases/request-withdrawal/request-withdrawal.usecase.ts`

### 2.3. Diagrama de Fluxo da Solicitação de Saque

```mermaid
sequenceDiagram
    participant Jogador
    participant API (Controller)
    participant RequestWithdrawalUseCase
    participant Banco de Dados

    Jogador->>API: POST /wallets/me/request-withdrawal (valor, senha)
    API->>RequestWithdrawalUseCase: execute(userId, dto)
    RequestWithdrawalUseCase->>Banco de Dados: Inicia Transação
    RequestWithdrawalUseCase->>Banco de Dados: Busca Carteira e Senha
    RequestWithdrawalUseCase->>RequestWithdrawalUseCase: Valida Senha e Saldo Real
    RequestWithdrawalUseCase->>Banco de Dados: Busca ActiveBonus
    alt Bônus Ativo Encontrado
        RequestWithdrawalUseCase->>Banco de Dados: Zera bonusBalance na Wallet
        RequestWithdrawalUseCase->>Banco de Dados: Atualiza status do ActiveBonus para 'FORFEITED'
    end
    RequestWithdrawalUseCase->>Banco de Dados: Debita valor do realBalance
    RequestWithdrawalUseCase->>Banco de Dados: Cria transação de WITHDRAWAL
    RequestWithdrawalUseCase->>Banco de Dados: Finaliza Transação
    RequestWithdrawalUseCase-->>API: Sucesso
    API-->>Jogador: 204 No Content
```