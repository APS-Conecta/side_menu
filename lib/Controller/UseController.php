<?php

declare(strict_types=1);

// SPDX-FileCopyrightText: 2026 APS Conecta
// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\SideMenu\Controller;

use OCA\SideMenu\Service\AppRepository;
use OCA\SideMenu\Service\UseScores;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\FrontpageRoute;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

/**
 * The uses of the person who is signed in, and of nobody else: no route takes a person.
 */
class UseController extends Controller
{
    public function __construct(
        string $appName,
        IRequest $request,
        protected AppRepository $appRepository,
        protected UseScores $useScores,
        protected ?string $userId,
    ) {
        parent::__construct($appName, $request);
    }

    #[NoAdminRequired]
    #[FrontpageRoute(verb: 'GET', url: '/use')]
    public function scores(): JSONResponse
    {
        return new JSONResponse((object) $this->useScores->get($this->userId));
    }

    /**
     * Counts a use of $app, the id of a navigation entry. One that the person's menu does not have
     * is ignored; an entry such as `<id>_index` counts for the app that the menu lists.
     */
    #[NoAdminRequired]
    #[FrontpageRoute(verb: 'POST', url: '/use')]
    public function add(string $app = ''): JSONResponse
    {
        $id = $this->appRepository->getVisibleApps()[$app]['id'] ?? null;

        if (null !== $id) {
            $this->useScores->add($this->userId, $id);
        }

        return new JSONResponse();
    }
}
