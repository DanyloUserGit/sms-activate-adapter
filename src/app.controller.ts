import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { AppService } from './app.service';
import { pvacodes_url } from './utils';
import { parse } from 'path';

@Controller('stubs')
export class AppController {
  constructor(private readonly appService: AppService) { }

  @Get('handler_api.php')
  async handler(
    @Query('action') action: string,

    // common
    @Query('api_key') apiKey?: string,

    // getNumber params
    @Query('service') service?: string,
    @Query('operator') operator?: string,
    @Query('ref') ref?: string,
    @Query('country') country?: string,
    @Query('phoneException') phoneException?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('useCashBack') useCashBack?: string,
    @Query('activationType') activationType?: string,
    @Query('language') language?: string,
    @Query('userId') userId?: string,
    @Query('id') id?: string,
    @Query('status') status?: string,
    @Query('forward') forward?: string,
  ) {
    if (!action) {
      throw new BadRequestException('Missing action');
    }

    switch (action) {
      case 'getBalance':
        return this.appService.getBalance();

      case 'getCountries':
        return this.appService.getCountries();

      case 'getServicesList':
        return this.appService.getServicesList(country || '');

      case 'getNumber':
        if (!service) {
          throw new BadRequestException('Missing service');
        }
        return await this.appService.getNumber({
          service: service || "fb",
          country: country || "USA",
          phoneException,
        });
      case 'getStatus':
        if (!id) {
          throw new BadRequestException('Missing number');
        }
        return await this.appService.getSMS(id)
      case 'setStatus':
        if (!id) {
          throw new BadRequestException('Missing number');
        }
        if (parseInt(status as string) !== 8) {
          throw new BadRequestException('Missing status');
        }
        return await this.appService.setStatus(id);

      default:
        throw new BadRequestException(`Unknown action: ${action}`);
    }
  }
}
