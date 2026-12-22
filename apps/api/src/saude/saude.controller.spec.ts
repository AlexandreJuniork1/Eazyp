import { SaudeController } from './saude.controller.js';

describe('SaudeController', () => {
  it('informa que a API está disponível', () => {
    expect(new SaudeController().verificar()).toEqual({ status: 'ok', servico: 'eazyp-api' });
  });
});
