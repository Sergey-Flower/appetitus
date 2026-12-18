<?php
// api.php — отдаёт данные в JSON, принимает POST для добавления/редактирования/удаления

header('Content-Type: application/json; charset=utf-8');

$dataFile   = __DIR__ . '/data.php';
$customFile = __DIR__ . '/custom_items.json';

$base = require $dataFile;

// Пустая структура custom
$emptyCustom = ['rolls' => [], 'pizza' => [], 'other' => [], 'combo' => []];

// Читаем пользовательские позиции
$custom = $emptyCustom;
if (file_exists($customFile)) {
    $raw = file_get_contents($customFile);
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) {
        foreach ($emptyCustom as $k => $v) {
            if (!isset($decoded[$k]) || !is_array($decoded[$k])) {
                $decoded[$k] = [];
            }
        }
        $custom = $decoded;
    }
}

// Объединяем базовые + пользовательские
$items = $base['items'];
foreach ($base['categories'] as $catKey => $meta) {
    if (!isset($items[$catKey])) $items[$catKey] = [];
}
foreach ($custom as $catKey => $list) {
    if (!isset($items[$catKey])) $items[$catKey] = [];
    $items[$catKey] = array_merge($items[$catKey], $list);
}

// Пересчитываем максимальные id по категориям
$maxIds = [];
foreach ($items as $catKey => $list) {
    $max = 0;
    foreach ($list as $it) {
        if (isset($it['id']) && (int)$it['id'] > $max) $max = (int)$it['id'];
    }
    $maxIds[$catKey] = $max;
}

// --- POST ---
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action  = $_POST['action']  ?? '';
    $catKey  = $_POST['cat']     ?? '';
    $payload = $_POST['payload'] ?? '';
    $id      = isset($_POST['id']) ? (int)$_POST['id'] : 0;

    // Проверка категории
    if (!isset($base['categories'][$catKey])) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Неизвестная категория']);
        exit;
    }

    // ---------- ADD ----------
    if ($action === 'add') {
        $newItem = json_decode($payload, true);
        if (!is_array($newItem)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Некорректный payload']);
            exit;
        }

        $newItem['id']     = $maxIds[$catKey] + 1;
        $newItem['custom'] = true;

        $custom[$catKey][] = $newItem;

        $ok = file_put_contents(
            $customFile,
            json_encode($custom, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
            LOCK_EX
        );

        if ($ok === false) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Не удалось записать файл']);
            exit;
        }

        echo json_encode(['ok' => true, 'item' => $newItem]);
        exit;
    }

    // ---------- UPDATE ----------
    if ($action === 'update') {
        if (!$id) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Не указан id']);
            exit;
        }

        $newItem = json_decode($payload, true);
        if (!is_array($newItem)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Некорректный payload']);
            exit;
        }

        // Ищем в custom
        $found = false;
        foreach ($custom[$catKey] as $idx => $it) {
            if ((int)$it['id'] === $id) {
                $newItem['id']     = $id;
                $newItem['custom'] = true;
                $custom[$catKey][$idx] = $newItem;
                $found = true;
                break;
            }
        }

        if (!$found) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Позиция не найдена (редактировать можно только добавленные вручную)']);
            exit;
        }

        $ok = file_put_contents(
            $customFile,
            json_encode($custom, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
            LOCK_EX
        );

        if ($ok === false) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Не удалось записать файл']);
            exit;
        }

        echo json_encode(['ok' => true, 'item' => $newItem]);
        exit;
    }

    // ---------- DELETE ----------
    if ($action === 'delete') {
        if (!$id) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Не указан id']);
            exit;
        }

        $before = count($custom[$catKey]);
        $custom[$catKey] = array_values(array_filter(
            $custom[$catKey],
            fn($it) => (int)$it['id'] !== $id
        ));

        if (count($custom[$catKey]) === $before) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Позиция не найдена (удалять можно только добавленные вручную)']);
            exit;
        }

        $ok = file_put_contents(
            $customFile,
            json_encode($custom, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
            LOCK_EX
        );

        if ($ok === false) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Не удалось записать файл']);
            exit;
        }

        echo json_encode(['ok' => true]);
        exit;
    }

    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Неизвестное действие']);
    exit;
}

// --- GET ---
$response = [
    'categories'         => $base['categories'],
    'subcats'            => $base['subcats'],
    'popular'            => $base['popular'],
    'emoji_presets'      => $base['emoji_presets']      ?? [],
    'ingredient_presets' => $base['ingredient_presets'] ?? [],
    'tag_presets'        => $base['tag_presets']        ?? [],
    'items'              => $items,
];

echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);