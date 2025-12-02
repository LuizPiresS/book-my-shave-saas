import {
  PrismaClient,
  Volatility,
  Prisma,
  GameType,
  PixKeyType,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

// Instancia o Prisma Client
const prisma = new PrismaClient();

// Define as roles padrão que a aplicação precisa para funcionar.
const defaultRoles: Prisma.RoleCreateInput[] = [
  {
    name: 'ADMIN',
    description:
      'Administrador do sistema com acesso total a todas as funcionalidades.',
    isDeleted: false,
    isActive: true,
  },
  {
    // Renomeando para 'CLIENT' para ser mais semântico no contexto do cassino.
    name: 'CLIENT',
    description: 'Usuário padrão do cassino (jogador).',
    isDeleted: false,
    isActive: true,
  },
];

// Define os jogos padrão que a aplicação precisa para funcionar.
const defaultGames: Prisma.GameCreateInput[] = [
  {
    name: 'Fortune Tiger',
    description:
      'Um emocionante caça-níquel 3x3 com o tema do Tigre da Sorte. Gire para ter a chance de ativar o recurso de re-spin e multiplicar seus ganhos!',
    rtp: 96.71,
    type: GameType.SLOT,
    volatility: Volatility.MEDIUM,
    thumbnailUrl: 'https://assets.example.com/games/fortune-tiger-thumb.png',
    isActive: true,
    // Adicionamos a configuração do jogo aqui.
    config: {
      paytable: { '🍊': 5, '💎': 10, '💰': 25, '🐯': 80 },
      reelConfigs: [
        { '🍒': 20, BAR: 20, '🍊': 40, '💎': 12, '💰': 6, '🐯': 2 },
        { '🍒': 30, BAR: 25, '🍊': 28, '💎': 10, '💰': 5, '🐯': 2 },
        { '🍒': 40, BAR: 25, '🍊': 25, '💎': 7, '💰': 2, '🐯': 1 },
      ],
      paylines: [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 4, 8],
        [2, 4, 6],
      ],
      wildSymbol: '🐯',
      fillerSymbols: ['🍒', 'BAR'],
    },
  },
];

async function main() {
  console.log(`Iniciando o processo de seeding...`);

  console.log('--- Seeding Roles ---');
  for (const roleData of defaultRoles) {
    // Usa 'upsert' para criar a role se ela não existir, ou atualizar a descrição se já existir.
    // A verificação é feita pelo campo 'name', que é único.
    const role = await prisma.role.upsert({
      where: { name: roleData.name },
      update: {
        description: roleData.description,
      },
      create: roleData,
    });
    console.log(`Role "${role.name}" criada/atualizada com ID: ${role.id}`);
  }

  // --- Seeding Admin User (APENAS em ambiente de desenvolvimento) ---
  if (process.env.NODE_ENV !== 'production') {
    console.log('--- Seeding Admin User ---');
    const adminEmail = 'admin@goldentiger.bet';
    const adminCpf = '00000000000'; // CPF para o admin de desenvolvimento
    const adminPassword = 'supersecret'; // Senha para ambiente de desenvolvimento

    const adminRole = await prisma.role.findUnique({
      where: { name: 'ADMIN' },
    });

    if (adminRole) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);

      const adminUser = await prisma.user.upsert({
        where: { cpf: adminCpf },
        update: {}, // Não atualiza nada se o admin já existir
        create: {
          email: adminEmail,
          cpf: adminCpf,
          password: hashedPassword,
          isActive: true, // Ativa o usuário admin por padrão
          emailVerifiedAt: new Date(),
          roles: {
            connect: { id: adminRole.id },
          },
          // Cria uma carteira vazia para o administrador
          Wallet: { create: {} },
        },
      });
      console.log(
        `Usuário Administrador "${adminUser.email}" criado/verificado.`,
      );
    }
  }

  // --- Seeding Player User (APENAS em ambiente de desenvolvimento) ---
  if (process.env.NODE_ENV !== 'production') {
    console.log('--- Seeding Player User ---');
    const playerEmail = 'player@goldentiger.bet';
    // Usamos um CPF e uma chave PIX que são válidos no ambiente Sandbox do Asaas,
    // conforme a documentação de testes do gateway.
    const playerCpf = '99991111140';
    const playerPassword = 'password123'; // Senha para ambiente de desenvolvimento
    const withdrawalPassword = '123456'; // Senha de saque para o jogador de desenvolvimento

    const clientRole = await prisma.role.findUnique({
      where: { name: 'CLIENT' },
    });

    if (clientRole) {
      const hashedLoginPassword = await bcrypt.hash(playerPassword, 10);
      const hashedWithdrawalPassword = await bcrypt.hash(
        withdrawalPassword,
        10,
      );

      const playerUser = await prisma.user.upsert({
        // Altera a condição para o e-mail, que é o identificador mais estável para o usuário de teste.
        where: { email: playerEmail },
        update: {
          // Garante que, se o usuário for encontrado, seu CPF e dados da carteira sejam atualizados
          // para os valores de teste mais recentes.
          cpf: playerCpf,
          Wallet: {
            update: {
              pixKeyType: PixKeyType.EMAIL,
              pixKey: 'cliente-a00001@pix.bcb.gov.br', // Chave PIX de E-mail válida para o Sandbox.
              withdrawalPassword: hashedWithdrawalPassword,
            },
          },
        },
        create: {
          email: playerEmail,
          cpf: playerCpf,
          password: hashedLoginPassword,
          isActive: true, // Ativa o usuário player por padrão
          emailVerifiedAt: new Date(),
          roles: { connect: { id: clientRole.id } },
          // O saldo inicial é creditado como dinheiro real.
          // A chave PIX e senha de saque são pré-configuradas para facilitar os testes.
          Wallet: {
            create: {
              realBalance: 100.0,
              pixKeyType: PixKeyType.EMAIL,
              pixKey: 'cliente-a00001@pix.bcb.gov.br', // Chave PIX de E-mail válida para o Sandbox.
              withdrawalPassword: hashedWithdrawalPassword,
            },
          },
        },
      });
      console.log(
        `Usuário Jogador "${playerUser.email}" criado/verificado com PIX e senha de saque.`,
      );
    }
  }

  console.log('--- Seeding Games ---');
  for (const gameData of defaultGames) {
    const game = await prisma.game.upsert({
      where: { name: gameData.name },
      update: {
        description: gameData.description,
        rtp: gameData.rtp,
        type: gameData.type,
        volatility: gameData.volatility,
        thumbnailUrl: gameData.thumbnailUrl,
        config: gameData.config,
        isActive: gameData.isActive,
      },
      create: gameData,
    });
    console.log(`Jogo "${game.name}" criado/atualizado com ID: ${game.id}`);
  }

  console.log(`Seeding finalizado com sucesso.`);
}

// Executa a função principal e garante que a conexão com o banco seja fechada.
main()
  .catch((e: unknown) => {
    console.error('Ocorreu um erro durante o seeding:', e);
    process.exit(1);
  })
  // eslint-disable-next-line @typescript-eslint/no-misused-promises
  .finally(() => {
    return prisma.$disconnect();
  });
