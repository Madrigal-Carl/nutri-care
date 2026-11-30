<?php

namespace App\Support;

/**
 * Builds a LIKE pattern from user input. % and _ are escaped so they match themselves
 * (MySQL's default LIKE escape character is the backslash).
 */
class SearchTerm
{
    public static function contains(string $term): string
    {
        return '%'.addcslashes(trim($term), '\\%_').'%';
    }
}
