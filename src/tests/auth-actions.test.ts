/** @jest-environment node */
jest.mock('server-only', () => ({}), { virtual: true });
jest.mock('next/navigation', () => ({ redirect: jest.fn((url: string) => { throw new Error(`REDIRECT:${url}`); }) }));
jest.mock('@/server/ihelper-id/accounts', () => ({
 authenticateAccount: jest.fn(), createAccount: jest.fn(), createEmailVerificationToken: jest.fn(),
 DuplicateEmailError: class DuplicateEmailError extends Error {}, EmailNotVerifiedError: class EmailNotVerifiedError extends Error {}, InvalidCredentialsError: class InvalidCredentialsError extends Error {}
}));
jest.mock('@/server/ihelper-id/session', () => ({ createSession: jest.fn() }));
jest.mock('@/server/ihelper-id/mailer', () => ({ sendVerificationEmail: jest.fn() }));
jest.mock('@/server/ihelper-id/registration-notifier', () => ({ notifyIhelperIdRegistration: jest.fn() }));
jest.mock('@/lib/logger', () => ({ __esModule: true, default: { error: jest.fn() } }));
import { redirect } from 'next/navigation';
import { loginAction, registerAction } from '@/app/[locale]/login/actions';
import { authenticateAccount, createAccount, createEmailVerificationToken, DuplicateEmailError, EmailNotVerifiedError, InvalidCredentialsError } from '@/server/ihelper-id/accounts';
import { createSession } from '@/server/ihelper-id/session';
import { sendVerificationEmail } from '@/server/ihelper-id/mailer';
import { notifyIhelperIdRegistration } from '@/server/ihelper-id/registration-notifier';
const account={id:'test-id',email:'qa@example.invalid',name:'Тест',phone:'',referralCode:'QA',emailVerified:true,yandexId:'',yandexLogin:'',avatarUrl:'',createdAt:new Date()};
const form=(extra: Record<string,string>={})=>{const data=new FormData();Object.entries({email:account.email,password:'ExamplePassword8',passwordRepeat:'ExamplePassword8',name:'Тест',phone:'',...extra}).forEach(([k,v])=>data.set(k,v));return data};
beforeEach(()=>{jest.mocked(redirect).mockImplementation((url: string)=>{throw new Error(`REDIRECT:${url}`)});jest.mocked(createAccount).mockResolvedValue(account);jest.mocked(authenticateAccount).mockResolvedValue(account);jest.mocked(createEmailVerificationToken).mockResolvedValue('test-token');jest.mocked(sendVerificationEmail).mockResolvedValue({ok:true});jest.mocked(notifyIhelperIdRegistration).mockResolvedValue({ok:true});});
it('returns mismatch feedback without creating a user, then accepts a corrected attempt',async()=>{
 expect(await registerAction({},form({passwordRepeat:'OtherPassword8'}))).toEqual({message:'Пароли не совпадают.'});expect(createAccount).not.toHaveBeenCalled();
 await expect(registerAction({},form())).rejects.toThrow('REDIRECT:/login?mode=login&notice=verify-email&email=qa%40example.invalid');expect(createAccount).toHaveBeenCalledTimes(1);
});
it('does not echo passwords in returned feedback',async()=>{
 jest.mocked(createAccount).mockRejectedValue(new DuplicateEmailError('Аккаунт существует'));
 const state=await registerAction({},form());expect(state).toEqual({message:'Аккаунт существует'});expect(JSON.stringify(state)).not.toContain('ExamplePassword8');
});
it('does not leak unexpected database errors into registration feedback',async()=>{
 jest.mocked(createAccount).mockRejectedValue(new Error('postgres://private.invalid secret'));
 expect(await registerAction({},form())).toEqual({message:'Не удалось создать аккаунт. Попробуйте позже.'});
});
it('reports verification delivery failure as an existing account, rather than a completed email delivery',async()=>{
 jest.mocked(sendVerificationEmail).mockResolvedValue({ok:false,reason:'offline'});
 await expect(registerAction({},form())).rejects.toThrow('notice=verification-pending');expect(createAccount).toHaveBeenCalledTimes(1);
});
it('allows resending verification if token creation failed after account creation',async()=>{
 jest.mocked(createEmailVerificationToken).mockRejectedValue(new Error('offline'));
 expect(await registerAction({},form())).toEqual(expect.objectContaining({verificationEmail:account.email}));
});
it('returns unverified-email feedback without creating a session',async()=>{
 jest.mocked(authenticateAccount).mockRejectedValue(new EmailNotVerifiedError('Подтвердите почту'));
 expect(await loginAction({},form())).toEqual({message:'Подтвердите почту',verificationEmail:account.email});expect(createSession).not.toHaveBeenCalled();
});
it('allows retrying incorrect credentials in the same form and then redirects after session creation',async()=>{
 jest.mocked(authenticateAccount).mockRejectedValueOnce(new InvalidCredentialsError('Неверный пароль'));
 expect(await loginAction({},form())).toEqual({message:'Неверный пароль'});
 await expect(loginAction({},form({return_to:'/cabinet?welcome=1'}))).rejects.toThrow('REDIRECT:/cabinet?welcome=1');expect(createSession).toHaveBeenCalledWith(account.id);
});
it.each(['https://outside.invalid','//outside.invalid','/\\outside.invalid'])('does not redirect a logged-in user outside the site: %s',async returnTo=>{
 await expect(loginAction({},form({return_to:returnTo}))).rejects.toThrow('REDIRECT:/cabinet');
});
it('preserves the SSO return destination after registration',async()=>{
 const path='/auth/ihelper-id/authorize?client_id=mp&state=example';
 await expect(registerAction({},form({return_to:path}))).rejects.toThrow('return_to='+encodeURIComponent(path));
});
it.each<Record<string, string>>([{email:'invalid'},{password:'short',passwordRepeat:'short'}])('validates before side effects: %j',async extra=>{
 expect(await registerAction({},form(extra))).toHaveProperty('message');expect(createAccount).not.toHaveBeenCalled();
});
