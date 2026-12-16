import { IsInt, IsObject, Min } from 'class-validator';

// 내용의 안쪽 모양(형광펜 조각처럼 글자와 객체가 섞인 줄)은 class-validator 로 나타내기 어려워 domain 의 readPortfolioContent 가 검사함
export class SavePortfolioDto {
  @IsObject()
  content: Record<string, unknown>;

  /** 편집기를 열 때 받은 판 번호. 아직 고친 적 없으면 0 */
  @IsInt()
  @Min(0)
  version: number;
}
