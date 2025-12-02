import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { User } from '@prisma/client';
import {
  IUserRepository,
  USER_REPOSITORY_TOKEN,
} from '../../domain/repositories/user.repository.interface';
import { CreateUserDto } from '../../presentation/http/dtos/create-user.dto';
import { UpdateUserDto } from '../../presentation/http/dtos/update-user.dto';
import { ActivateUserUseCase } from '../use-cases/activate-user/activate-user.usecase';
import { ResendActivationEmailUseCase } from '../use-cases/resend-activation-email/resend-activation-email.usecase';
import { CreateUserUseCase } from '../use-cases/create-user/create-user.usecase';
import { ResendActivationDto } from '../../presentation/http/dtos/resend-activation.dto';

@Injectable()
export class UserService {
  constructor(
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly activateUserUseCase: ActivateUserUseCase,
    private readonly resendActivationEmailUseCase: ResendActivationEmailUseCase,
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Delega a criação do usuário para o UseCase dedicado.
   */
  async create(createUserDto: CreateUserDto): Promise<void> {
    await this.createUserUseCase.execute(createUserDto);
  }

  /**
   * Delega a ativação da conta para o UseCase dedicado.
   */
  async activate(token: string) {
    return this.activateUserUseCase.execute(token);
  }

  /**
   * Delega o reenvio do e-mail de ativação para o UseCase dedicado.
   */
  async resendActivation(dto: ResendActivationDto): Promise<void> {
    await this.resendActivationEmailUseCase.execute(dto);
  }

  /**
   * Busca todos os usuários e remove a senha antes de retornar.
   */
  async findAll(): Promise<Omit<User, 'password'>[]> {
    const users = await this.userRepository.findMany();
    return users.map((user) => {
      const { password, ...result } = user;
      return result;
    });
  }

  /**
   * Busca um único usuário pelo ID.
   * Busca o objeto completo e omite a senha para segurança.
   * Este padrão é mais robusto a mudanças no schema do que usar 'select'.
   */
  async findOne(id: string): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findByUnique({ id });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    // Omite a senha antes de retornar o objeto do usuário.
    const { password, ...result } = user;
    return result;
  }

  /**
   * Atualiza os dados de um usuário.
   */
  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.update({ id }, updateUserDto);
    const { password, ...result } = user;
    return result;
  }

  /**
   * Realiza o soft-delete de um usuário.
   */
  async remove(id: string): Promise<void> {
    // Primeiro, verifica se o usuário existe para dar um erro claro.
    const userExists = await this.userRepository.exists({ id });
    if (!userExists) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    await this.userRepository.softDelete({ id });
  }
}
