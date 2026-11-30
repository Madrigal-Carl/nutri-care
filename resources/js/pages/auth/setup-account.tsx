import { Form, Head, Link, setLayoutProps, usePage } from '@inertiajs/react';
import { Check, Mail } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { login } from '@/routes';

type Props =
    | { expired: true }
    | { expired: false; name: string; email: string; barangay: string | null };

// Account setup from the invite link (design/SetupAccount.dc.html).
export default function SetupAccount(props: Props) {
    setLayoutProps(
        props.expired
            ? {
                  title: 'Link expired',
                  description: 'This invite can’t be used any more.',
              }
            : {
                  title: 'Set up your NutriCare account',
                  description:
                      'Confirm your email and choose a password. You can log in right after.',
              },
    );

    return (
        <>
            <Head
                title={props.expired ? 'Link expired' : 'Set up your account'}
            />
            {props.expired ? <ExpiredLink /> : <SetupForm {...props} />}
            <p className="mt-6 text-center text-xs text-muted-foreground">
                Didn’t expect this email? You can ignore it; no account is
                activated until a password is set.
            </p>
        </>
    );
}

function ExpiredLink() {
    return (
        <div className="grid gap-4">
            <Alert className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
                <AlertDescription className="text-inherit">
                    This setup link has expired or was already used. Links work
                    for 72 hours.
                </AlertDescription>
            </Alert>
            <p className="text-sm text-muted-foreground">
                Ask your administrator to resend the invite from the Health
                workers page. If you’ve already set your password, log in
                instead.
            </p>
            <Button asChild className="w-full">
                <Link href={login()}>Go to log in</Link>
            </Button>
        </div>
    );
}

function SetupForm({
    name,
    email,
    barangay,
}: {
    name: string;
    email: string;
    barangay: string | null;
}) {
    const { url } = usePage();
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');

    // Mirrors the server rule Password::min(8)->numbers() + confirmed, as live hints only.
    const rules: [string, boolean][] = [
        ['At least 8 characters', password.length >= 8],
        ['Includes a number', /[0-9]/.test(password)],
        [
            'Both passwords match',
            password.length > 0 && password === confirmation,
        ],
    ];

    return (
        <Form
            action={url}
            method="post"
            resetOnError={['password', 'password_confirmation']}
        >
            {({ processing, errors }) => (
                <div className="grid gap-5">
                    <div className="flex items-center gap-2.5 rounded-lg border border-teal-100 bg-teal-50 px-3 py-2.5 text-sm text-teal-900 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-100">
                        <Mail className="size-4 shrink-0" aria-hidden />
                        <span>
                            Verifying <strong>{email}</strong>
                            {barangay && <> · Brgy. {barangay}</>}
                        </span>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="name">Full name</Label>
                        <Input
                            id="name"
                            value={name}
                            readOnly
                            className="bg-muted text-muted-foreground"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="password">New password</Label>
                        <PasswordInput
                            id="password"
                            name="password"
                            autoComplete="new-password"
                            autoFocus
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                        />
                        <InputError message={errors.password} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="password_confirmation">
                            Confirm password
                        </Label>
                        <PasswordInput
                            id="password_confirmation"
                            name="password_confirmation"
                            autoComplete="new-password"
                            value={confirmation}
                            onChange={(event) =>
                                setConfirmation(event.target.value)
                            }
                        />
                    </div>

                    <ul
                        className="grid gap-1.5 text-sm"
                        aria-label="Password requirements"
                    >
                        {rules.map(([label, met]) => (
                            <li
                                key={label}
                                className={cn(
                                    'flex items-center gap-2',
                                    met
                                        ? 'text-green-700 dark:text-green-400'
                                        : 'text-muted-foreground',
                                )}
                            >
                                {met ? (
                                    <Check className="size-3.5" aria-hidden />
                                ) : (
                                    <span
                                        className="flex size-3.5 items-center justify-center"
                                        aria-hidden
                                    >
                                        <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                                    </span>
                                )}
                                {label}
                                <span className="sr-only">
                                    {met ? '(met)' : '(not met)'}
                                </span>
                            </li>
                        ))}
                    </ul>

                    <Button
                        type="submit"
                        className="w-full"
                        disabled={processing || rules.some(([, met]) => !met)}
                        data-test="setup-account-button"
                    >
                        {processing && <Spinner />}
                        Verify email and set password
                    </Button>
                </div>
            )}
        </Form>
    );
}
