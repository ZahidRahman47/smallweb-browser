import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import type { SiteView } from '@smallweb/shared';
import { Types } from 'mongoose';
import { ParseAddressPipe } from '../../common/pipes/parse-address.pipe.js';
import { PublishSiteDto } from './dto/publish-site.dto.js';
import { SitesService } from './sites.service.js';

@Controller('sites')
export class SitesController {
  constructor(private readonly sites: SitesService) {}

  /** The current version of a site. 404 = Nowhere. */
  @Get(':address')
  get(@Param('address', ParseAddressPipe) address: string): Promise<SiteView> {
    return this.sites.getByAddress(address);
  }

  /** An exact earlier (or current) version, for restore on return. */
  @Get(':address/revisions/:revisionId')
  getRevision(
    @Param('address', ParseAddressPipe) address: string,
    @Param('revisionId', ParseObjectIdPipe) revisionId: Types.ObjectId,
  ): Promise<SiteView> {
    return this.sites.getRevision(address, revisionId);
  }

  /** Publish a new site, or a new revision of your own. */
  @Post()
  publish(@Body() dto: PublishSiteDto): Promise<SiteView> {
    return this.sites.publish(dto);
  }
}
