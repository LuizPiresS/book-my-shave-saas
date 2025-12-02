import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import {
  IWalletRepository,
  WALLET_REPOSITORY_TOKEN,
} from '../../../domain/repositories/wallet.repository.interface';
import { SetWithdrawalPasswordDto } from '../../../presentation/http/dtos/set-withdrawal-password.dto';
import {
  IUserRepository,
  USER_REPOSITORY_TOKEN,
} from '../../../../users/domain/repositories/user.repository.interface';

@Injectable()
export class SetWithdrawalPasswordUseCase {
  constructor(
    @Inject(WALLET_REPOSITORY_TOKEN)
    private readonly walletsRepository: IWalletRepository,
    // A senha de login do usuário é necessária para autorizar a criação da senha de saque.
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly usersRepository: IUserRepository,
  ) {}

  async execute(
    userId: string,
    setWithdrawalPasswordDto: SetWithdrawalPasswordDto,
  ): Promise<void> {
    const { currentPassword, newWithdrawalPassword } = setWithdrawalPasswordDto;

    // 1. Busca o usuário para verificar sua senha de login atual.
    const user = await this.usersRepository.findByUnique({ id: userId });
    if (!user) {
      // Este caso é raro, pois o usuário deve estar autenticado.
      throw new NotFoundException('Usuário não encontrado.');
    }

    // 2. Verifica se a senha de login fornecida está correta.
    const isPasswordCorrect = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!isPasswordCorrect) {
      throw new UnauthorizedException('A senha de login atual está incorreta.');
    }

    // 3. Busca a carteira do usuário usando o método correto.
    const wallet = await this.walletsRepository.findByUserId(userId);
    if (!wallet) {
      throw new NotFoundException('Carteira não encontrada.');
    }

    // 4. Impede que a senha seja redefinida por este endpoint se já existir.
    if (wallet.withdrawalPassword) {
      throw new ConflictException('A senha de saque já foi definida.');
    }

    // 5. Criptografa e salva a nova senha de saque.
    const hashedWithdrawalPassword = await bcrypt.hash(
      newWithdrawalPassword,
      10,
    );

    await this.walletsRepository.update(wallet.id, {
      withdrawalPassword: hashedWithdrawalPassword,
    });
  }
}
