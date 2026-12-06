<?php

/*
 | BE-02 | Nilai di file ini adalah PROVISIONAL sampai API-OD-04/05/06/09 disetujui Project Lead.
 | Jangan dianggap keputusan final. Ubah di sini, bukan di dalam service.
 */
return [
    'matching' => [
        'algorithm_version' => env('CP_MATCHING_VERSION', 'provisional-0.1'),
        // PROVISIONAL (API-OD-05): jumlah bobot harus 1.0
        'weights' => [
            'skill' => 0.8,
            'interest' => 0.2,
        ],
        // PROVISIONAL (API-OD-06): syarat minimum data untuk menjalankan matching
        'min_known_skills' => 3,
        // PROVISIONAL: batas label relevansi (skor 0-100)
        'labels' => [
            ['min' => 70, 'label' => 'high'],
            ['min' => 40, 'label' => 'medium'],
            ['min' => 0, 'label' => 'low'],
        ],
        // Backend tidak dibatasi 5 hasil; batas 5 hanya tampilan UI
        'max_results' => 20,
    ],

    // PROVISIONAL (API-OD-04): rentang skala level skill
    'skill_levels' => ['min' => 0, 'max' => 5],

    'published_status' => 'published',

    'ai' => [
        // Sampai provider benar-benar terintegrasi & diuji (API-OD-09), mode SELALU 'fallback'
        'provider' => env('CP_AI_PROVIDER'),
        'timeout' => (int) env('CP_AI_TIMEOUT', 15),
    ],
    // PROVISIONAL (menunggu konfirmasi BE-01/Project Lead): standar pagination
    'pagination' => [
        'default_per_page' => 20,
        'max_per_page' => 100,
    ],

    // Nilai status publikasi konten yang boleh diisi admin (PROVISIONAL)
    'publication_statuses' => ['draft', 'published', 'archived'],

    // API Admin BE-02 (guides, learning_resources, template roadmap).
    // MATI secara default sampai scope BE-02 dikonfirmasi dan permission BE-01 tersedia.
    // 'ability' = nama Gate/permission dari BE-01; bila belum didefinisikan, semua request ditolak (403).
    'admin' => [
        'enabled' => (bool) env('CP_ADMIN_API_ENABLED', false),
        'ability' => env('CP_ADMIN_ABILITY', 'manage-be02-content'),
    ],
];
