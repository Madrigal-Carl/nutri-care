<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * After login, send each role to its own home: admins to /admin, health workers to /dashboard.
 * A page saved before login is honoured only when the user's role may open it.
 */
class LoginResponse implements LoginResponseContract
{
    /**
     * @param  Request  $request
     */
    public function toResponse($request): Response
    {
        if ($request->wantsJson()) {
            return new JsonResponse(['two_factor' => false], 200);
        }

        $home = $request->user()->hasRole('admin') ? '/admin' : '/dashboard';
        $intended = $request->session()->pull('url.intended');

        return redirect()->to(is_string($intended) && $this->roleCanOpen($request, $intended) ? $intended : $home);
    }

    /**
     * Whether the route behind the URL has no `role:` middleware, or one the user has.
     */
    private function roleCanOpen(Request $request, string $url): bool
    {
        try {
            $route = Route::getRoutes()->match(Request::create($url));
        } catch (Throwable) {
            return false;
        }

        foreach ($route->gatherMiddleware() as $middleware) {
            if (is_string($middleware) && str_starts_with($middleware, 'role:')) {
                return $request->user()->hasAnyRole(explode('|', substr($middleware, 5)));
            }
        }

        return true;
    }
}
