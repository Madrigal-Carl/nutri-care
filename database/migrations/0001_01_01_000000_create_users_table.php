<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id()->comment('Primary key');
            $table->string('name')->comment('Full name shown on records the user created');
            $table->string('email')->unique('uq_users_email')->comment('Login email, unique');
            $table->timestamp('email_verified_at')->nullable()->comment('Set when the invite link is used; NULL = pending');
            $table->string('password')->comment('Bcrypt hash; random until the invite is accepted');
            $table->string('remember_token', 100)->nullable()->comment('"Remember me" session token');
            $table->timestamp('created_at')->nullable()->comment('When the account was created');
            $table->timestamp('updated_at')->nullable()->comment('When the account was last changed');
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};
