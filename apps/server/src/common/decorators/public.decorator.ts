import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * 标记无需登录即可访问的接口（登录、健康检查）。
 * 默认所有接口都要求登录，避免新增控制器时忘记鉴权。
 */
export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC_KEY, true);
