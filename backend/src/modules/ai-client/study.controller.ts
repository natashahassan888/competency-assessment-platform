import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ServiceUnavailableException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';
import { IsString, MaxLength, IsBoolean } from 'class-validator';
class StudyInput {
  @IsString() @MaxLength(160) title: string;
  @IsBoolean() basics: boolean;
}
@Controller('study')
@UseGuards(JwtAuthGuard)
export class StudyController {
  constructor(private config: ConfigService) {}
  // Keep Python private and surface useful errors to the learner.
  async request(path: string, body: any) {
    const base = this.config.get('AI_SERVICE_URL', 'http://localhost:8000');
    const r = await fetch(base + '/api/v1/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    }).catch(() => null);
    if (!r) throw new ServiceUnavailableException('Start the Python service');
    if (!r.ok)
      throw new BadRequestException(
        path === 'resume' ? 'Use a readable PDF or DOCX' : 'Train the model first',
      );
    return r.json();
  }
  @Post() run(@Body() b: StudyInput) {
    return this.request('study', b);
  }
  @Post('resume')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 3000000 } }))
  parse(@UploadedFile() file: any) {
    if (!file || !/\.(pdf|docx)$/i.test(file.originalname))
      throw new BadRequestException('Choose PDF or DOCX');
    return this.request('resume', { content: file.buffer.toString('base64') });
  }
}
