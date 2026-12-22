import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

export interface Saude {
  status: 'ok';
  servico: string;
}

/** Permite ao desktop e ao Docker confirmar que a API está no ar. */
@ApiTags('saude')
@Controller('saude')
export class SaudeController {
  @Get()
  @ApiOperation({ summary: 'Verifica se a API está no ar' })
  @ApiOkResponse({ description: 'API disponível' })
  verificar(): Saude {
    return { status: 'ok', servico: 'eazyp-api' };
  }
}
