/// <reference types="multer" />
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ActiveUserData } from '../../common/interfaces';
import { MediaCategory } from '../../generated/prisma/enums';
import { MEDIA_RULES } from '../media/media-rules';
import { AuthService } from './auth.service';
import {
  LoginDto,
  LogoutDto,
  RefreshTokenDto,
  RegisterAgentDto,
  RegisterBuyerDto,
  RegisterCompanyDto,
} from './dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register/buyer')
  @ApiOperation({ summary: 'Register a new buyer account' })
  @ApiResponse({ status: 201, description: 'Buyer registered successfully' })
  async registerBuyer(@Body() dto: RegisterBuyerDto) {
    return this.authService.registerBuyer(dto);
  }

  @Public()
  @Post('register/agent')
  @ApiOperation({
    summary:
      'Register a new agent under an existing company (PENDING verification)',
  })
  @ApiResponse({ status: 201, description: 'Agent registered successfully' })
  async registerAgent(@Body() dto: RegisterAgentDto) {
    return this.authService.registerAgent(dto);
  }

  @Public()
  @Post('register/company')
  @UseInterceptors(
    FileInterceptor('proofDocument', {
      limits: {
        fileSize: MEDIA_RULES[MediaCategory.PROOF_DOC].maxBytes,
        files: 1,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiExtraModels(RegisterCompanyDto)
  @ApiBody({
    schema: {
      allOf: [
        { $ref: getSchemaPath(RegisterCompanyDto) },
        {
          type: 'object',
          required: ['proofDocument'],
          properties: {
            proofDocument: { type: 'string', format: 'binary' },
          },
        },
      ],
    },
  })
  @ApiOperation({
    summary:
      'Register a new company with its proof document (PENDING verification)',
    description: 'proofDocument: PDF, JPEG or PNG, at most 10 MB.',
  })
  @ApiResponse({ status: 201, description: 'Company registered successfully' })
  async registerCompany(
    @Body() dto: RegisterCompanyDto,
    @UploadedFile() proofDocument: Express.Multer.File | undefined,
  ) {
    return this.authService.registerCompany(dto, proofDocument);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate credentials and return JWT tokens' })
  @ApiResponse({ status: 200, description: 'User logged in successfully' })
  @ApiResponse({ status: 429, description: 'Too many failed logins' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue new JWT pair' })
  @ApiResponse({ status: 200, description: 'Tokens rotated successfully' })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current session profile with nested role record',
  })
  @ApiResponse({ status: 200, description: 'Session profile returned' })
  async me(@CurrentUser() user: ActiveUserData) {
    return this.authService.getProfile(user);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and invalidate current session tokens' })
  @ApiResponse({ status: 200, description: 'Session invalidated successfully' })
  async logout(@CurrentUser() user: ActiveUserData, @Body() dto: LogoutDto) {
    return this.authService.logout(user, dto);
  }
}
