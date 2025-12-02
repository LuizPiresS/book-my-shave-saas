# Sistema de Jogo Comprovadamente Justo (Provably Fair)

Este documento descreve a implementação do sistema de RNG (Random Number Generator) auditável, conhecido como "Provably Fair". O objetivo é garantir total transparência e provar matematicamente que o resultado de cada jogada é justo e não foi manipulado pelo servidor.

## 1. O Problema: Confiança no RNG

Um gerador de números aleatórios padrão (como `Math.random()` ou mesmo `crypto.randomInt`) é imprevisível, mas não é **verificável**. O jogador precisa confiar cegamente que o servidor gerou um resultado justo.

O sistema "Provably Fair" resolve isso ao criar um mecanismo criptográfico que permite a qualquer pessoa (o jogador, um auditor) verificar a integridade de cada jogada.

---

## 2. Os Componentes Criptográficos

O sistema se baseia em três peças de informação que, combinadas, geram o resultado do jogo de forma determinística.

1.  **Semente do Servidor (`serverSeed`)**
    *   Um dado secreto e aleatório gerado pelo nosso servidor **antes** de qualquer aposta.

2.  **Hash da Semente do Servidor (`serverSeedHash`)**
    *   Uma "impressão digital" (hash SHA-256) da `serverSeed`.
    *   É como um envelope lacrado: nós mostramos o envelope (o hash) ao jogador antes da aposta, provando que já nos comprometemos com um resultado, mas sem revelar o conteúdo (a semente).

3.  **Semente do Cliente (`clientSeed`)**
    *   Um dado fornecido pelo jogador (ou pelo navegador dele).
    *   Isso garante que o servidor não possa pré-calcular resultados que o favoreçam, pois a entrada do jogador influencia o resultado final.

4.  **Nonce**
    *   Um número que incrementa a cada jogada feita com o mesmo par de sementes (`serverSeed` + `clientSeed`). Isso garante que, mesmo que o jogador aposte várias vezes sem trocar de semente, cada resultado será único.

---

## 3. Fluxo de Execução de uma Jogada

O processo garante que nem o servidor nem o jogador possam manipular o resultado.

```mermaid
sequenceDiagram
    participant Jogador (Frontend)
    participant API (Backend)
    participant RNG Service
    participant Banco de Dados

    API->>API: 1. Gera `serverSeed` secreta
    API->>API: 2. Calcula `serverSeedHash`

    Note over Jogador, API: O jogador pode solicitar o hash a qualquer momento para confirmar que o servidor se comprometeu.

    Jogador->>API: 3. Inicia aposta (envia `betAmount` e `clientSeed`)

    API->>Banco de Dados: 4. Busca o `nonce` (ex: total de transações + 1)

    API->>RNG Service: 5. Chama `play(..., serverSeed, clientSeed, nonce)`

    RNG Service->>RNG Service: 6. Gera resultado determinístico usando HMAC-SHA256(serverSeed, clientSeed:nonce)

    RNG Service-->>API: 7. Retorna o resultado do jogo (grade, prêmio)

    API->>Banco de Dados: 8. Salva a transação com **TODAS as provas**: `serverSeed` (revelada), `serverSeedHash`, `clientSeed`, `nonce` e `metadata` da jogada.

    API-->>Jogador: 9. Envia o resultado do jogo e a `serverSeed` original.

    Note over Jogador: 10. O jogador agora tem todas as peças para verificar a jogada de forma independente.
```

---

## 4. Implementação Técnica

A lógica está distribuída em pontos estratégicos da nossa arquitetura.

### 4.1. Armazenamento da Prova (`schema.prisma`)

Adicionamos campos à tabela `Transaction` para armazenar todas as evidências necessárias para a auditoria de cada aposta e ganho.

```prisma
// src/prisma/schema.prisma

model Transaction {
  // ...
  serverSeedHash String? @map("server_seed_hash")
  serverSeed     String? @map("server_seed")
  clientSeed     String? @map("client_seed")
  nonce          Int?
  metadata       Json?
  // ...
}
```

### 4.2. RNG Determinístico (`SlotMachineService`)

O coração do sistema. O método `crypto.randomInt` foi substituído por um gerador determinístico que usa HMAC-SHA256. A mesma combinação de `serverSeed`, `clientSeed` e `nonce` **sempre** produzirá a mesma sequência de números pseudoaleatórios.

> **Ponto de Interesse no Código:**
> `src/modules/game-engine/application/services/slot-machine.service.ts` (método `createDeterministicRng`)

### 4.3. Orquestração (`PlayGameUseCase`)

Este caso de uso é responsável por orquestrar todo o processo:
1.  Gerar a `serverSeed` e seu `hash`.
2.  Obter o `nonce` para a jogada.
3.  Chamar o `SlotMachineService` com os parâmetros criptográficos.
4.  Salvar a transação no banco de dados com todas as provas.

> **Ponto de Interesse no Código:**
> `src/modules/game-engine/application/use-cases/play-game/play-game.usecase.ts`

---

## 5. Como Verificar uma Jogada (Exemplo)

Qualquer pessoa pode pegar os dados de uma transação e executar um código como este para validar o resultado.

```javascript
// Exemplo de script de verificação em JavaScript (Node.js)
const crypto = require('crypto');

function createDeterministicRng(serverSeed, clientSeed, nonce) {
  let counter = 0;
  return () => {
    const hmac = crypto.createHmac('sha256', serverSeed);
    hmac.update(`${clientSeed}:${nonce}:${counter}`);
    const hex = hmac.digest('hex');
    const int = parseInt(hex.substring(0, 8), 16);
    counter++;
    return int / 0x100000000; // Retorna um número entre 0 e 1
  };
}

// 1. Pegue os dados da transação no banco de dados
const serverSeed = "a1b2c3..."; // A semente revelada
const clientSeed = "my-lucky-seed";
const nonce = 12345;

// 2. Recrie o gerador de números
const rng = createDeterministicRng(serverSeed, clientSeed, nonce);

// 3. Gere os números e compare com o resultado do jogo
// Por exemplo, para uma grade 3x3, gere 9 números e mapeie para os índices dos rolos.
const firstRandomValue = rng();
const secondRandomValue = rng();
// ... e assim por diante.

console.log('Se os resultados baterem, a jogada é comprovadamente justa!');
```