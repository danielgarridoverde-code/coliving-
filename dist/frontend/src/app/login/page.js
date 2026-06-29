"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = LoginPage;
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const use_auth_1 = require("@/features/auth/use-auth");
const api_client_1 = require("@/lib/api-client");
const loginSchema = zod_2.z.object({
    username: zod_2.z.string().min(1, 'Username is required'),
    pin: zod_2.z.string().min(4, 'PIN must be at least 4 digits'),
});
function LoginPage() {
    const login = (0, use_auth_1.useLogin)();
    const { register, handleSubmit, formState: { errors }, } = (0, react_hook_form_1.useForm)({ resolver: (0, zod_1.zodResolver)(loginSchema) });
    const onSubmit = (values) => login.mutate(values);
    return (<div className="flex min-h-screen items-center justify-center bg-muted px-4">
      <div className="w-full max-w-sm rounded-lg border bg-card p-8 shadow-sm">
        <h1 className="mb-1 text-2xl font-bold">COLIVING</h1>
        <p className="mb-6 text-sm text-muted-foreground">Sign in to your account</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label htmlFor="username">Username</label_1.Label>
            <input_1.Input id="username" autoComplete="username" {...register('username')}/>
            {errors.username && <p className="text-sm text-destructive">{errors.username.message}</p>}
          </div>

          <div className="space-y-2">
            <label_1.Label htmlFor="pin">PIN</label_1.Label>
            <input_1.Input id="pin" type="password" inputMode="numeric" autoComplete="current-password" {...register('pin')}/>
            {errors.pin && <p className="text-sm text-destructive">{errors.pin.message}</p>}
          </div>

          {login.isError && (<p className="text-sm text-destructive">
              {login.error instanceof api_client_1.ApiError ? login.error.message : 'Login failed'}
            </p>)}

          <button_1.Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </button_1.Button>
        </form>
      </div>
    </div>);
}
//# sourceMappingURL=page.js.map