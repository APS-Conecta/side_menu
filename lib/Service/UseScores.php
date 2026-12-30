<?php

declare(strict_types=1);

// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\SideMenu\Service;

use OCA\SideMenu\AppInfo\Application;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;

/**
 * How much each person uses each app: a score per app, in one preference of the person, with the
 * week the scores were last brought up to date. It holds no date or time of a use, and only the
 * person reads it (UseController).
 */
class UseScores
{
    private const PREFERENCE = 'use-scores';
    private const WEEK = 7 * 24 * 3600;
    // What is left of a score after a week: half in four weeks.
    private const LEFT_AFTER_A_WEEK = 0.84;

    public function __construct(
        protected IConfig $config,
        protected ITimeFactory $time,
    ) {
    }

    /**
     * The person's score of each app, by its id.
     */
    public function get(string $userId): array
    {
        return $this->upToDate($userId)['scores'];
    }

    public function add(string $userId, string $app): void
    {
        $use = $this->upToDate($userId);
        $use['scores'][$app] = ($use['scores'][$app] ?? 0) + 1;

        $this->config->setUserValue($userId, Application::APP_ID, self::PREFERENCE, json_encode($use));
    }

    /**
     * The saved scores in this week's worth. A saved value that cannot be read counts as empty.
     */
    protected function upToDate(string $userId): array
    {
        // Weeks since 1970, not a date.
        $week = intdiv($this->time->getTime(), self::WEEK);
        $use = json_decode($this->config->getUserValue($userId, Application::APP_ID, self::PREFERENCE), true);

        if (!is_int($use['week'] ?? null) || !is_array($use['scores'] ?? null)) {
            return ['week' => $week, 'scores' => []];
        }

        $left = self::LEFT_AFTER_A_WEEK ** max(0, $week - $use['week']);

        return [
            'week' => max($week, $use['week']),
            'scores' => array_map(fn ($score) => $score * $left, array_filter($use['scores'], is_numeric(...))),
        ];
    }
}
