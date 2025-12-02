import { Injectable } from '@nestjs/common';

@Injectable()
export class WalletsService {
  // O WalletsService foi simplificado. A lógica de negócio complexa agora é
  // orquestrada pelo WalletsController, que injeta e executa os UseCases
  // apropriados para cada endpoint. Esta abordagem melhora a separação de
  // responsabilidades e a clareza do código, eliminando a camada de serviço
  // como um simples proxy.
  constructor() {}
}
