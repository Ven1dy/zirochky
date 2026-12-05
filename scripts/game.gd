## Endless 3- or 5-lane star race for a small child (the lane count is picked in the menu, L).
## Menu: Left / Right (or tap a side) pick who rides or runs, Enter / Space (or tap the middle) starts.
## Race: Left / Right (A / D, or tap a side). Space / Enter (or tap the hero): the hero's voice.
## Escape returns to the menu. M (or the note button in the menu) toggles music. No game over.
## F (or the "FPS" button under the note in the menu) cycles the frame cap: 60 / 72 / 120 / 144.
##
## Look: a perspective road running to the horizon, drawn in code. Heroes, stars and roadside things
## are "stickers": every shape is drawn once inflated in INK (the outline), then in its own colours.
extends Node2D

## Picked in the menu (3 or 5). Five lanes are a bit narrower, so the road still fits the screen.
var LANES := 3
var LANE_W := 230.0
const LANE_OPTS: Array[int] = [3, 5]
const LANE_W_BY := {3: 230.0, 5: 200.0}
const ROW_GAP := 500.0
const SPEED := 220.0
const MIN_SPEED := 170.0
const MAX_SPEED := 560.0
const ACCEL := 230.0
const COAST := 70.0
const BRAKE := 420.0
const RIDE_COUNT := 13
const STARS_PER_CHEER := 10
const STARS_PER_SEASON := 20
const MAGNET_TIME := 6.0
const CHEER_TIME := 2.4
const SAVE_PATH := "user://save.cfg"

## Perspective. Logic still works in flat "road units"; d = distance ahead of the hero.
const DEPTH := 380.0
const VIEW_DIST := 6400.0
const FOG_NEAR := 2300.0
const FOG_FAR := 6100.0
const HORIZON := 0.27
const CAR_Y := 0.79
const SEG := 150.0
const KERB := 20.0
const VERGE := 46.0
## Decor is laid out in lots: each side of the road is cut into stretches LOT long, and each lot holds
## at most one small scene by the road and one further out (see NEAR_SCENES / FAR_SCENES).
const LOT := 470.0
## Camera follows the hero sideways by this share of its lane offset; the backdrop layers then slide
## by different amounts (PAR_*), which gives the parallax. PAR_M = extra width drawn past the screen edges.
const CAM_FOLLOW := 0.55
const PAR_M := 220.0
const PAR_NEAR := 0.78
const PAR_FAR := 1.0
const PAR_PEAKS := 1.2
const PAR_SKY := 1.35
## Gentle road bends (purely visual: lanes and hits stay straight). BEND = sideways shift of the horizon
## end of the road at full curve, as a share of the screen width; the bend grows with (1 - scale)^2.
## CURVE_L1/L2 = wavelengths of the two sines the curvature is made of; CURVE_DEAD = share of the
## curve wave that stays straight; CURVE_LOOK = how far ahead the horizon shows the curve.
## SWAY = backdrop slide in px per road unit at full curve (times k^2 per layer: sky most, near hills least).
const BEND := 0.22
const CURVE_L1 := 7400.0
const CURVE_L2 := 12900.0
const CURVE_DEAD := 0.22
const CURVE_LOOK := 1600.0
const CURVE_MENU := 0.5
const SWAY := 0.14
const HERO_SC := 1.1
const STAR_R := 40.0
const STAR_LIFT := 46.0

const INK := Color("#3a2b4d")
const EYE := Color("#2a2140")
const GLASS := Color("#a9e4ff")
const TIRE := Color("#3b3548")
const SKIN := Color("#f7cfa6")
const OUT8 := [
	Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1),
	Vector2(0.707, 0.707), Vector2(-0.707, 0.707), Vector2(0.707, -0.707), Vector2(-0.707, -0.707),
]

var lane := 1
var car_x := 0.0
var car_ready := false
var edge := 0.0
var move_cd := 0.0
var menu_cd := 0.0
var road := 0.0
var menu_scroll := 0.0
var next_row := 0.0
var row_index := 0
var score := 0
var score_pop := 0.0
var hurt_cd := 0.0
var wobble := 0.0
var wobble_t := 0.0
var shake_amp := 0.0
var shake_t := 0.0
var anim := 0.0
var clock := 0.0
var boot := 0
var shown := 0.0
var picking := true
var started := false
var pick := 0

var heroes: Array[Dictionary] = []
var items: Array[Dictionary] = []
var decor: Array[Dictionary] = []
## Index of the next lot to build, and how many of each landmark a biome stretch already has.
var lot_next := 0
var lot_marks: Dictionary = {}
## Far-pool things may use an impostor a little above IMP_MAX (slight upscale, they stay small).
var imp_stretch := 1.0
## Sideways camera pan in screen px (smoothed), and the draw offset the backdrop layers start from.
var cam := 0.0
var layer_root := Vector2.ZERO
## Road bend: px of sideways shift at the horizon (smoothed), its fade-in, the backdrop slide it built up
## (px), the current backdrop layer's own sideways shift, and the last world position seen.
var bend := 0.0
var bend_k := 0.0
var sway := 0.0
var lay_sh := 0.0
var lay_sw := 0.0
var bend_w := 0.0
## Depths the long ground strips are split at this frame (the road's segment ends, thinned out far away).
var bend_ds := PackedFloat32Array()
var strip_idx: Dictionary = {}
## Debug/screenshot hook: when not NAN, the curvature is forced to this value (-1..1).
var curve_force := NAN
var pops: Array[Dictionary] = []
var floaters: Array[Dictionary] = []

var ui_font: Font
var collect_sfx: AudioStreamPlayer
var bump_sfx: AudioStreamPlayer
var voice_sfx: AudioStreamPlayer
var cheer_sfx: AudioStreamPlayer
var rainbow_sfx: AudioStreamPlayer
var music: AudioStreamPlayer
var voices: Dictionary = {}

var total_stars := 0
var music_on := true
## Frame-rate cap: F (or the button under the note in the menu) cycles it.
const FPS_CAPS: Array[int] = [60, 72, 120, 144]
var fps_cap := 144
var themes: Array[Dictionary] = []
var theme_from := 0
var theme_to := 0
var theme_t := 1.0
var weather: Array[Dictionary] = []
var weather_cd := 0.0
var cheer_t := 0.0
var cheer_text := ""
var cheer_sub := ""
var magnet_t := 0.0
var rows_since_rainbow := 0
var tap_dir := 0
var hold_gas := 0
var say_t := 0.0
var honk_cd := 0.0

## Drawing state: cached view size, screen-shake offset, outline pass.
var vs := Vector2(1280, 720)
var base_off := Vector2.ZERO
var ink := false
var ink_w := 0.0
var sprites: Dictionary = {}
var speed := MIN_SPEED
var gas := 0
var ink_col := INK
var fog_k := 0.0
var fog_col := Color.WHITE

const SPRITE_PX := 250.0
const SPRITE_GROUND := 44.0
const ICON_SC := 0.36
const RUNNER_BOOST := 1.18


func _ready() -> void:
	if impostor_mode:
		set_process(false)
		set_process_unhandled_input(false)
		texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
		return
	randomize()
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	var sys := SystemFont.new()
	sys.font_names = PackedStringArray(["Segoe UI", "Arial", "Tahoma"])
	sys.font_weight = 900
	ui_font = sys
	vs = _view()
	_build_heroes()
	_build_themes()
	_load()
	_apply_fps()
	_make_decor()
	_make_sounds()
	_make_impostors()
	_make_star_sheet()


func _build_heroes() -> void:
	# snd: notes in Hz (0 = pause), dur: seconds. Used for the hero's voice.
	heroes = [
		{"id": "car", "name": "Машинка", "run": false, "color": Color("#ff4d5a"),
			"say": "Біп-біп!", "snd": [660.0, 0.0, 660.0], "dur": 0.36},
		{"id": "race", "name": "Гоночна", "run": false, "color": Color("#3d8bff"),
			"say": "Вжу-у-ух!", "snd": [300.0, 380.0, 460.0, 540.0, 620.0, 700.0, 780.0], "dur": 0.42},
		{"id": "taxi", "name": "Таксі", "run": false, "color": Color("#ffd23f"),
			"say": "Біп!", "snd": [587.0, 0.0, 587.0], "dur": 0.3},
		{"id": "bus", "name": "Автобус", "run": false, "color": Color("#ff9f1c"),
			"say": "Ту-ту!", "snd": [392.0, 330.0], "dur": 0.5},
		{"id": "tractor", "name": "Трактор", "run": false, "color": Color("#3cb44a"),
			"say": "Тр-тр-тр!", "snd": [165.0, 0.0, 165.0, 0.0, 165.0, 0.0, 165.0], "dur": 0.42},
		{"id": "fire", "name": "Пожежна", "run": false, "color": Color("#e23b3b"),
			"say": "Іу-іу!", "snd": [880.0, 660.0, 880.0, 660.0], "dur": 0.8},
		{"id": "police", "name": "Поліція", "run": false, "color": Color("#f7f8fb"),
			"say": "Віу-віу!", "snd": [988.0, 740.0, 988.0, 740.0], "dur": 0.7},
		{"id": "bike", "name": "Велик", "run": false, "color": Color("#7d5cff"),
			"say": "Дзінь-дзінь!", "snd": [1568.0, 0.0, 1568.0], "dur": 0.3},
		{"id": "girl_bike", "name": "Соня", "run": false, "tall": true, "color": Color("#ff6fae"),
			"say": "Дзінь! Привіт!", "snd": [1319.0, 0.0, 1760.0, 0.0, 1319.0], "dur": 0.42},
		{"id": "boy_bmx", "name": "Максим", "run": false, "tall": true, "color": Color("#ff7a1a"),
			"say": "Йо-хо!", "snd": [523.0, 784.0, 1047.0], "dur": 0.34},
		{"id": "girl_trike", "name": "Марійка", "run": false, "tall": true, "color": Color("#ffc61a"),
			"say": "Дзінь-дзілінь!", "snd": [1760.0, 1568.0, 1760.0, 1568.0], "dur": 0.4},
		{"id": "boy_mtb", "name": "Тарасик", "run": false, "tall": true, "color": Color("#13b8a6"),
			"say": "Вперед!", "snd": [392.0, 523.0, 659.0, 784.0], "dur": 0.4},
		{"id": "truck", "name": "Вантажівка", "run": false, "color": Color("#4aa3df"),
			"say": "Ду-ду!", "snd": [262.0, 0.0, 262.0], "dur": 0.5},
		{"id": "kid", "name": "Малюк", "run": true, "color": Color("#ff8fab"),
			"say": "Ура!", "snd": [523.0, 659.0, 784.0], "dur": 0.36},
		{"id": "dog", "name": "Песик", "run": true, "color": Color("#e0a15a"),
			"say": "Гав-гав!", "snd": [440.0, 330.0, 0.0, 440.0, 330.0], "dur": 0.45},
		{"id": "cat", "name": "Киця", "run": true, "color": Color("#f3a35c"),
			"say": "Мяу!", "snd": [700.0, 900.0, 800.0, 600.0], "dur": 0.5},
		{"id": "bunny", "name": "Зайчик", "run": true, "color": Color("#fff7ef"),
			"say": "Стриб!", "snd": [800.0, 1000.0, 1200.0], "dur": 0.22},
		{"id": "duck", "name": "Качка", "run": true, "color": Color("#ffe14a"),
			"say": "Кря-кря!", "snd": [600.0, 500.0, 0.0, 600.0, 500.0], "dur": 0.4},
		{"id": "dino", "name": "Динозавр", "run": true, "color": Color("#6bcb77"),
			"say": "Р-р-р!", "snd": [196.0, 185.0, 175.0, 165.0], "dur": 0.55},
		{"id": "bear", "name": "Ведмедик", "run": true, "color": Color("#c68642"),
			"say": "Гр-р-р!", "snd": [233.0, 220.0, 208.0], "dur": 0.5},
		{"id": "frog", "name": "Жабка", "run": true, "color": Color("#62d26f"),
			"say": "Ква-ква!", "snd": [300.0, 0.0, 300.0], "dur": 0.32},
		{"id": "fox", "name": "Лисичка", "run": true, "color": Color("#ff7a3c"),
			"say": "Тяф!", "snd": [900.0, 700.0], "dur": 0.24},
		{"id": "panda", "name": "Панда", "run": true, "color": Color("#f4f4f4"),
			"say": "Ням-ням!", "snd": [523.0, 587.0, 0.0, 523.0, 587.0], "dur": 0.45},
		{"id": "penguin", "name": "Пінгвін", "run": true, "color": Color("#2b2b2b"),
			"say": "Пі-пі!", "snd": [1000.0, 1200.0, 0.0, 1000.0, 1200.0], "dur": 0.36},
	]


func _build_themes() -> void:
	# fx: falling particles for the season ("" = none).
	themes = [
		{"name": "Літо", "fx": "",
			"sky_top": Color("#46acff"), "sky_bot": Color("#d4f0ff"),
			"hill_far": Color("#a6dc8f"), "hill_near": Color("#72c65c"),
			"ground": Color("#86d461"), "ground2": Color("#7acb56"), "verge": Color("#5eae49"),
			"leaf": [Color("#2f9a48"), Color("#3fb257"), Color("#55c768"), Color("#8fe06a")],
			"field_a": Color("#f4d35e"), "field_b": Color("#a8d86a"), "water": Color("#4cb8f2"), "sand": Color("#f7e2a3")},
		{"name": "Осінь", "fx": "leaves",
			"sky_top": Color("#6fb3e8"), "sky_bot": Color("#ffe3c2"),
			"hill_far": Color("#e2bf72"), "hill_near": Color("#d39a4b"),
			"ground": Color("#cdc35e"), "ground2": Color("#c2b752"), "verge": Color("#a89a3e"),
			"leaf": [Color("#e0561f"), Color("#ec842b"), Color("#f5ad3c"), Color("#ffd166")],
			"field_a": Color("#c98f4e"), "field_b": Color("#e6b85c"), "water": Color("#4b9ccc"), "sand": Color("#e9cf95")},
		{"name": "Зима", "fx": "snow",
			"sky_top": Color("#8ec2ec"), "sky_bot": Color("#eef6ff"),
			"hill_far": Color("#e4eef8"), "hill_near": Color("#cfe0ef"),
			"ground": Color("#f2f8fd"), "ground2": Color("#e6eff8"), "verge": Color("#cddff0"),
			"leaf": [Color("#2e6b4f"), Color("#3b7f5f"), Color("#4f9672"), Color("#ffffff")],
			"field_a": Color("#f7fbff"), "field_b": Color("#e4eef7"), "water": Color("#cfe7f5"), "sand": Color("#eef4fa")},
		{"name": "Весна", "fx": "petals",
			"sky_top": Color("#7cc8ff"), "sky_bot": Color("#ffe9f4"),
			"hill_far": Color("#bde79f"), "hill_near": Color("#8fd677"),
			"ground": Color("#9ce177"), "ground2": Color("#8fd76a"), "verge": Color("#68bb58"),
			"leaf": [Color("#ee7fab"), Color("#f69cbf"), Color("#fac1d6"), Color("#ffe3ee")],
			"field_a": Color("#c79a6a"), "field_b": Color("#a5e07c"), "water": Color("#59c3f0"), "sand": Color("#f6e4b0")},
	]


func _tc(key: String) -> Color:
	var a: Color = themes[theme_from][key]
	var b: Color = themes[theme_to][key]
	return a.lerp(b, theme_t)


func _leaf(i: int) -> Color:
	var a: Color = (themes[theme_from].leaf as Array)[i]
	var b: Color = (themes[theme_to].leaf as Array)[i]
	return a.lerp(b, theme_t)


func _season() -> String:
	return str(themes[theme_to].fx)


func _load() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(SAVE_PATH) != OK:
		return
	total_stars = int(cfg.get_value("game", "total", 0))
	music_on = bool(cfg.get_value("game", "music", true))
	fps_cap = int(cfg.get_value("game", "fps", 144))
	if not fps_cap in FPS_CAPS:
		fps_cap = 144
	_set_lanes(int(cfg.get_value("game", "lanes", 3)), false)
	pick = clampi(int(cfg.get_value("game", "pick", 0)), 0, heroes.size() - 1)
	# The roster grows over time, so the pick is remembered by id (the index is the old fallback).
	var pid := str(cfg.get_value("game", "pick_id", ""))
	for i in heroes.size():
		if str(heroes[i].id) == pid:
			pick = i


func _save() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("game", "total", total_stars)
	cfg.set_value("game", "music", music_on)
	cfg.set_value("game", "fps", fps_cap)
	cfg.set_value("game", "lanes", LANES)
	cfg.set_value("game", "pick", pick)
	cfg.set_value("game", "pick_id", str(heroes[pick].id))
	cfg.save(SAVE_PATH)


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		_save()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var k := event as InputEventKey
		if not k.pressed or k.echo:
			return
		if k.keycode == KEY_M:
			_toggle_music()
		elif k.keycode == KEY_F:
			_cycle_fps()
		elif k.keycode == KEY_L and (picking or not car_ready):
			_cycle_lanes()
		elif not picking and car_ready and k.keycode in [KEY_SPACE, KEY_ENTER, KEY_KP_ENTER]:
			_honk()
		return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index != MOUSE_BUTTON_LEFT:
			return
		if not mb.pressed:
			hold_gas = 0
			return
		var view := _view()
		var fx := mb.position.x / view.x
		if picking or not car_ready:
			if boot < 4:
				return
			if mb.position.distance_to(_music_btn()) < 48.0:
				_toggle_music()
				return
			if _fps_btn_rect().has_point(mb.position):
				_cycle_fps()
				return
			if _lanes_btn_rect().has_point(mb.position):
				_cycle_lanes()
				return
			if menu_cd > 0.0:
				return
			if fx < 0.33:
				_menu_step(-1)
			elif fx > 0.67:
				_menu_step(1)
			else:
				_begin()
				menu_cd = 0.4
			return
		var pedal := _pedal_at(mb.position)
		if pedal != 0:
			hold_gas = pedal
		elif mb.position.distance_to(Vector2(car_x + edge, _car_y())) < 80.0:
			_honk()
		else:
			tap_dir = -1 if mb.position.x < car_x else 1


func _apply_fps() -> void:
	Engine.max_fps = fps_cap


func _cycle_fps() -> void:
	fps_cap = FPS_CAPS[(FPS_CAPS.find(fps_cap) + 1) % FPS_CAPS.size()]
	_apply_fps()
	_save()


func _cycle_lanes() -> void:
	_set_lanes(LANE_OPTS[(LANE_OPTS.find(LANES) + 1) % LANE_OPTS.size()], true)
	if collect_sfx:
		collect_sfx.play()
	_save()


## Switches the road to n lanes: the hero moves to the middle one and a race in progress gets fresh rows.
func _set_lanes(n: int, reset_race: bool) -> void:
	if not n in LANE_OPTS:
		n = 3
	LANES = n
	LANE_W = float(LANE_W_BY[n])
	lane = floori(float(LANES) * 0.5)
	car_x = _lane_x(lane)
	if reset_race and started:
		_prefill()


func _toggle_music() -> void:
	music_on = not music_on
	if music:
		if music_on:
			music.play()
		else:
			music.stop()
	_save()


func _process(delta: float) -> void:
	delta = minf(delta, 0.05)
	vs = _view()
	boot += 1
	clock += delta
	anim = fmod(anim + delta * 9.0 * (speed / SPEED if car_ready and not picking else 1.0), TAU)
	menu_cd = maxf(0.0, menu_cd - delta)
	say_t = maxf(0.0, say_t - delta)
	honk_cd = maxf(0.0, honk_cd - delta)
	theme_t = minf(1.0, theme_t + delta / 1.5)
	_update_world(delta)
	var cam_to := 0.0
	if car_ready and not picking:
		cam_to = (car_x + edge - vs.x * 0.5) * CAM_FOLLOW
	cam = lerpf(cam, cam_to, 1.0 - exp(-3.2 * delta))
	_update_bend(delta)
	if picking or not car_ready:
		menu_scroll += 70.0 * delta
		_update_decor()
		_menu_input()
		_imp_step()
		_star_step()
		queue_redraw()
		return
	if menu_cd <= 0.0 and Input.is_key_pressed(KEY_ESCAPE):
		picking = true
		menu_cd = 0.35
		_save()
		queue_redraw()
		return
	_steer(delta)

	var view := vs
	var target := _lane_x(lane)
	car_x = lerpf(car_x, target, 1.0 - exp(-14.0 * delta))
	edge = lerpf(edge, 0.0, 1.0 - exp(-10.0 * delta))
	_throttle(delta)
	road += speed * delta
	shown += delta
	score_pop = maxf(0.0, score_pop - delta * 2.4)
	hurt_cd = maxf(0.0, hurt_cd - delta)
	wobble = maxf(0.0, wobble - delta * 1.5)
	wobble_t += delta * 28.0
	shake_amp = maxf(0.0, shake_amp - delta * 22.0)
	shake_t += delta * 46.0
	cheer_t = maxf(0.0, cheer_t - delta)
	magnet_t = maxf(0.0, magnet_t - delta)

	while next_row - road < VIEW_DIST:
		_spawn_row(next_row)
		next_row += ROW_GAP

	var car_pos := Vector2(car_x + edge, _car_y())
	for i in range(items.size() - 1, -1, -1):
		var it: Dictionary = items[i]
		var d := float(it.road_y) - road
		if d < -220.0:
			items.remove_at(i)
			continue
		var kind := str(it.kind)
		if it.has("mv"):
			_ob_move(it, delta, d)
		if kind == "star" and magnet_t > 0.0 and d < 330.0 and d > -30.0:
			it.pull = minf(1.0, float(it.get("pull", 0.0)) + delta * 2.6)
			if float(it.pull) >= 1.0:
				_collect(car_pos + Vector2(0, -40), 1)
				items.remove_at(i)
				continue
		if _hits(it, d, car_pos):
			if it.has("ob"):
				if _ob_react(it):
					items.remove_at(i)
				continue
			var at := _item_screen(it)
			if kind == "star":
				_collect(at, 1)
			elif kind == "rainbow":
				_collect_rainbow(at)
			items.remove_at(i)
	_ob_fx_step(delta)

	_update_decor()

	for i in range(pops.size() - 1, -1, -1):
		var p: Dictionary = pops[i]
		p.life = float(p.life) - delta
		if float(p.life) <= 0.0:
			pops.remove_at(i)
			continue
		p.p = p.p as Vector2 + (p.v as Vector2) * delta
		var grav := 90.0 if p.has("conf") else 280.0
		p.v = p.v as Vector2 + Vector2(0, grav) * delta

	for i in range(floaters.size() - 1, -1, -1):
		var f: Dictionary = floaters[i]
		f.life = float(f.life) - delta
		f.p = f.p as Vector2 + Vector2(0, -70) * delta
		if float(f.life) <= 0.0:
			floaters.remove_at(i)

	_update_weather(delta, view)
	# Last, so a hiccup in the decor cache can never stop the race.
	_imp_step()
	_star_step()
	queue_redraw()


func _update_weather(delta: float, view: Vector2) -> void:
	var fx := _season()
	weather_cd -= delta
	if fx != "" and weather_cd <= 0.0 and weather.size() < 46:
		weather_cd = 0.12
		weather.append({
			"p": Vector2(randf() * view.x, -20.0),
			"v": Vector2(randf_range(-30.0, 30.0), randf_range(60.0, 120.0)),
			"r": randf_range(3.0, 7.0),
			"rot": randf() * TAU,
			"sway": randf() * TAU,
			"kind": fx,
		})
	for i in range(weather.size() - 1, -1, -1):
		var w: Dictionary = weather[i]
		w.sway = float(w.sway) + delta * 2.0
		w.rot = float(w.rot) + delta * 2.5
		var v: Vector2 = w.v
		w.p = (w.p as Vector2) + Vector2(v.x + sin(float(w.sway)) * 30.0, v.y + speed * 0.35) * delta
		if (w.p as Vector2).y > view.y + 20.0:
			weather.remove_at(i)


func _menu_input() -> void:
	if boot < 4 or menu_cd > 0.0 or heroes.is_empty():
		return
	if Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER) or Input.is_key_pressed(KEY_SPACE):
		_begin()
		menu_cd = 0.4
		return
	var dir := 0
	if Input.is_key_pressed(KEY_LEFT) or Input.is_key_pressed(KEY_A):
		dir -= 1
	if Input.is_key_pressed(KEY_RIGHT) or Input.is_key_pressed(KEY_D):
		dir += 1
	if dir != 0:
		_menu_step(dir)


func _menu_step(dir: int) -> void:
	pick = posmod(pick + dir, heroes.size())
	menu_cd = 0.26
	_voice()


func _voice() -> void:
	var h := _hero()
	var id := str(h.id)
	if not voices.has(id):
		voices[id] = _wav(h.snd as Array, float(h.dur), 0.3, 0.4)
	say_t = 1.1
	if voice_sfx:
		voice_sfx.stream = voices[id]
		voice_sfx.play()


func _honk() -> void:
	if honk_cd > 0.0:
		return
	honk_cd = 0.45
	_voice()


func _hop() -> float:
	if say_t <= 0.0:
		return 0.0
	var k := clampf((1.1 - say_t) / 0.35, 0.0, 1.0)
	return -sin(k * PI) * 22.0


func _begin() -> void:
	picking = false
	tap_dir = 0
	if collect_sfx:
		collect_sfx.play()
	if started:
		return
	started = true
	car_x = _lane_x(lane)
	car_ready = true
	_prefill()


func _hero() -> Dictionary:
	return heroes[pick]


func _steer(delta: float) -> void:
	move_cd = maxf(0.0, move_cd - delta)
	var dir := 0
	if tap_dir != 0:
		dir = tap_dir
		tap_dir = 0
	elif move_cd > 0.0:
		return
	else:
		if Input.is_key_pressed(KEY_LEFT) or Input.is_key_pressed(KEY_A):
			dir -= 1
		if Input.is_key_pressed(KEY_RIGHT) or Input.is_key_pressed(KEY_D):
			dir += 1
	if dir == 0:
		return
	var nxt := lane + dir
	if nxt < 0 or nxt >= LANES:
		edge = float(dir) * 16.0
		shake_amp = maxf(shake_amp, 3.0)
		move_cd = 0.16
		return
	lane = nxt
	move_cd = 0.17


## Up / W: speed up. Nothing: roll slowly down to the cruising minimum. Down / S: brake harder.
func _throttle(delta: float) -> void:
	gas = 0
	if Input.is_key_pressed(KEY_UP) or Input.is_key_pressed(KEY_W):
		gas = 1
	elif Input.is_key_pressed(KEY_DOWN) or Input.is_key_pressed(KEY_S):
		gas = -1
	elif hold_gas != 0:
		gas = hold_gas
	if gas > 0:
		# Gentler push near the top speed.
		speed += ACCEL * delta * (1.0 - 0.6 * (speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED))
	elif gas < 0:
		speed -= BRAKE * delta
	else:
		speed -= COAST * delta
	speed = clampf(speed, MIN_SPEED, MAX_SPEED)


## On-screen pedals (mouse / touch): +1 gas, -1 brake, 0 none.
func _pedal_pos(dir: int) -> Vector2:
	return Vector2(vs.x - 66.0, vs.y - (172.0 if dir > 0 else 68.0))


func _pedal_at(p: Vector2) -> int:
	for dir in [1, -1]:
		if p.distance_to(_pedal_pos(dir)) < 46.0:
			return dir
	return 0


## 0 at rest speed, 1 at top speed.
func _speed01() -> float:
	return clampf((speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED), 0.0, 1.0)


func _prefill() -> void:
	items.clear()
	row_index = 0
	rows_since_rainbow = 0
	next_row = road + 460.0
	while next_row - road < VIEW_DIST:
		_spawn_row(next_row)
		next_row += ROW_GAP


func _spawn_row(road_y: float) -> void:
	# Rows spawn far ahead now, so judge by where the row is, not by time: no cones in the first ~9 s.
	var allow_cone := row_index >= 2 and road_y > 1860.0
	row_index += 1
	rows_since_rainbow += 1
	var order: Array[int] = []
	for i in LANES:
		order.append(i)
	order.shuffle()
	var first := "star"
	if row_index > 6 and rows_since_rainbow >= 9 and randf() < 0.3:
		first = "rainbow"
		rows_since_rainbow = 0
	items.append({"kind": first, "lane": order[0], "road_y": road_y})
	# Each obstacle takes two star-free lanes (pacers amble between them). Three lanes: at most one
	# obstacle a row, and then no second star. Five lanes: up to two obstacles, stars in what is left.
	var obs := 0
	if allow_cone and randf() < (0.4 if LANES <= 3 else 0.55):
		obs = 2 if LANES >= 5 and randf() < 0.4 else 1
	for j in obs:
		_ob_spawn(order[1 + 2 * j], order[2 + 2 * j], road_y + 36.0)
	var spare := order.slice(1 + 2 * obs)
	if spare.size() > 0 and randf() < 0.7:
		items.append({"kind": "star", "lane": spare[0], "road_y": road_y})
		if LANES >= 5 and spare.size() > 1 and randf() < 0.35:
			items.append({"kind": "star", "lane": spare[1], "road_y": road_y})


func _hits(it: Dictionary, d: float, car_pos: Vector2) -> bool:
	if absf(d) > 52.0:
		return false
	if it.has("ob"):
		return _ob_hits(it, car_pos)
	return absf(_lane_x(int(it.lane)) - car_pos.x) < LANE_W * 0.46


func _tier(n: int, per: int) -> int:
	return floori(float(n) / float(per))


func _collect_rainbow(at: Vector2) -> void:
	magnet_t = MAGNET_TIME
	for i in 18:
		var ang := TAU * float(i) / 18.0
		var life := randf_range(0.5, 0.9)
		pops.append({
			"p": at,
			"v": Vector2(cos(ang), sin(ang)) * randf_range(140.0, 300.0),
			"life": life,
			"maxl": life,
			"rad": randf_range(5.0, 10.0),
			"col": Color.from_hsv(float(i) / 18.0, 0.7, 1.0),
		})
	if rainbow_sfx:
		rainbow_sfx.play()
	_collect(at, 3)


func _milestones(prev: int) -> void:
	if _tier(score, STARS_PER_SEASON) > _tier(prev, STARS_PER_SEASON):
		var next := _tier(score, STARS_PER_SEASON) % themes.size()
		if next != theme_to:
			theme_from = theme_to
			theme_to = next
			theme_t = 0.0
		_cheer(str(themes[next].name) + "!", str(_tier(score, STARS_PER_CHEER) * STARS_PER_CHEER) + " зірочок!")
	elif _tier(score, STARS_PER_CHEER) > _tier(prev, STARS_PER_CHEER):
		var words: Array[String] = ["Молодець!", "Супер!", "Ура!", "Чудово!", "Клас!"]
		_cheer(words[randi() % words.size()], str(_tier(score, STARS_PER_CHEER) * STARS_PER_CHEER) + " зірочок!")


func _cheer(title: String, sub: String) -> void:
	cheer_t = CHEER_TIME
	cheer_text = title
	cheer_sub = sub
	var view := _view()
	var palette: Array[Color] = [
		Color("#ff4d5a"), Color("#ffe14a"), Color("#3d8bff"), Color("#3cb44a"), Color("#c084fc"), Color("#ff9f1c"),
	]
	for i in 70:
		var life := randf_range(1.6, 2.6)
		pops.append({
			"p": Vector2(randf() * view.x, randf_range(-80.0, -10.0)),
			"v": Vector2(randf_range(-60.0, 60.0), randf_range(20.0, 140.0)),
			"life": life,
			"maxl": life,
			"rad": randf_range(5.0, 9.0),
			"col": palette[i % palette.size()],
			"conf": true,
		})
	if cheer_sfx:
		cheer_sfx.play()
	_save()


func _collect(at: Vector2, amount: int) -> void:
	var prev := score
	score += amount
	total_stars += amount
	score_pop = 1.0
	floaters.append({"p": at + Vector2(0, -36), "life": 0.75, "txt": "+" + str(amount)})
	_milestones(prev)
	for i in 12:
		var ang := TAU * float(i) / 12.0
		var life := randf_range(0.35, 0.65)
		pops.append({
			"p": at,
			"v": Vector2(cos(ang), sin(ang)) * randf_range(90.0, 230.0),
			"life": life,
			"maxl": life,
			"rad": randf_range(4.0, 9.0),
			"col": Color("#ffe14a") if i % 2 == 0 else Color.WHITE,
		})
	if collect_sfx:
		collect_sfx.play()


## quiet: the obstacle plays its own sound (animals) instead of the thud.
func _bump(quiet: bool = false) -> void:
	hurt_cd = 0.55
	wobble = 1.0
	shake_amp = 9.0
	for i in 8:
		var ang := TAU * float(i) / 8.0
		var life := randf_range(0.25, 0.45)
		pops.append({
			"p": Vector2(car_x, _car_y()),
			"v": Vector2(cos(ang), sin(ang)) * randf_range(40.0, 120.0),
			"life": life,
			"maxl": life,
			"rad": randf_range(4.0, 7.0),
			"col": Color("#ffb15a"),
		})
	if bump_sfx and not quiet:
		bump_sfx.play()


# ---------------------------------------------------------------------------
# World: decor that lives along the road
# ---------------------------------------------------------------------------

func _world() -> float:
	return road + menu_scroll


func _make_decor() -> void:
	decor.clear()
	lot_marks.clear()
	lot_next = floori((_world() - 300.0) / LOT)
	_fill_lots()


## Builds the lots that have come into view (both sides of the road).
func _fill_lots() -> void:
	var w := _world()
	# The world jumped (new race, debug teleport): start over from here.
	if float(lot_next) * LOT > w + VIEW_DIST + 3.0 * LOT or float(lot_next) * LOT < w - 3.0 * LOT:
		decor.clear()
		lot_next = floori((w - 300.0) / LOT)
	while float(lot_next) * LOT < w + VIEW_DIST + 300.0:
		for side: int in [-1, 1]:
			_build_lot(lot_next, side)
		lot_next += 1


func _update_decor() -> void:
	var w := _world()
	var i := decor.size() - 1
	while i >= 0:
		if float(decor[i].w) - w < -300.0:
			decor.remove_at(i)
		i -= 1
	_fill_lots()


## One lot on one side: a small scene by the road and another one further out (either may be empty).
func _build_lot(k: int, side: int) -> void:
	var wc := (float(k) + 0.5) * LOT
	var bi := _biome_at(wc)
	var seg := floori(wc / BIOME_LEN)
	var field := _in_field(wc)
	var wet := bi == B_LAKE and side > 0
	for near: bool in [true, false]:
		var table: Array
		if field:
			table = FIELD_NEAR if near else FIELD_FAR
		elif wet:
			table = WATER_NEAR if near else WATER_FAR
		else:
			table = (NEAR_SCENES if near else FAR_SCENES)[bi]
		var name := _pick_weighted(table)
		if name == "":
			continue
		# Landmarks are rare: a few per biome stretch at most.
		if LANDMARKS.has(name):
			var key := "%s:%d" % [name, seg]
			var n := int(lot_marks.get(key, 0))
			if n >= int(LANDMARKS[name]):
				continue
			lot_marks[key] = n + 1
		var w := wc + randf_range(-0.3, 0.3) * LOT
		if _river_gap(w) < RIVER_W * 0.5 + 240.0:
			continue
		_scene(name, w, side, bi)


func _pick_weighted(table: Array) -> String:
	var total := 0.0
	for e in table:
		total += float(e[1])
	var r := randf() * total
	for e in table:
		r -= float(e[1])
		if r <= 0.0:
			return str(e[0])
	return str(table[0][0])


## Adds one thing to the decor and returns it (so a scene can tweak it). Never inside a river.
func _put(kind: String, w: float, side: int, off: float, s := 1.0) -> Dictionary:
	if _river_gap(w) < RIVER_W * 0.5 + 70.0:
		return {}
	var d := {
		"kind": kind, "w": w, "side": side, "off": off, "s": s * randf_range(0.92, 1.08),
		"tint": randi() % 5, "ph": randf() * TAU, "flip": randf() < 0.5, "biome": _biome_at(w),
	}
	if off > 1300.0:
		d.far = true
	decor.append(d)
	return d


## A row of the same thing along the road (a hedge of trees, hay bales, sunflowers...).
func _row(kind: String, w: float, side: int, off: float, n: int, gap: float, s := 1.0) -> void:
	var w0 := w - gap * float(n - 1) * 0.5
	for i in n:
		_put(kind, w0 + gap * float(i) + randf_range(-0.15, 0.15) * gap, side, off + randf_range(-18.0, 18.0), s)


## A loose bunch of things around (w, off), e.g. a herd: n of kind within rw (along) x ro (across).
func _bunch(kind: String, w: float, side: int, off: float, n: int, rw: float, ro: float, s := 1.0) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for i in n:
		# Spread evenly around a little circle, then jitter, so they never stand on each other.
		var a := TAU * (float(i) + randf_range(-0.2, 0.2)) / float(n)
		var r := 0.45 + 0.55 * float(i % 2)
		out.append(_put(kind, w + cos(a) * rw * r, side, off + sin(a) * ro * r, s))
	return out


func _tree_kind(bi: int) -> String:
	if bi == B_MOUNT:
		return "pine"
	if bi == B_FOREST:
		return ["pine", "tree", "birch", "pine"][randi() % 4]
	return "birch" if randf() < 0.3 else "tree"


## Lays out one named scene with its centre at w, on side. Offsets are from the road edge.
func _scene(name: String, w: float, side: int, bi: int) -> void:
	match name:
		# --- by the road -------------------------------------------------------
		"tree":
			var off := randf_range(150.0, 480.0)
			_put(_tree_kind(bi), w, side, off, randf_range(0.95, 1.15))
			if randf() < 0.5:
				_put("bush", w + randf_range(80.0, 120.0) * (1.0 if randf() < 0.5 else -1.0), side, off - 50.0)
		"bushes":
			var off := randf_range(120.0, 380.0)
			_put("bush", w, side, off)
			_put("bush", w + 90.0, side, off + 40.0, 0.85)
			if randf() < 0.6:
				_put("flowers", w - 70.0, side, off - 30.0)
		"flowers":
			var off := randf_range(100.0, 300.0)
			_put("flowerbed", w, side, off)
			_put("flowers", w + 70.0, side, off - 25.0)
			if randf() < 0.5:
				_put("flowers", w - 60.0, side, off + 30.0)
			if randf() < 0.35:
				_put("butterfly", w + 20.0, side, off + 10.0)
		"rock":
			var off := randf_range(110.0, 420.0)
			_put("rock", w, side, off)
			_put("flowers" if bi != B_MOUNT else "rock", w + 60.0, side, off + 30.0, 0.8)
		"bunny":
			var off := randf_range(130.0, 360.0)
			_put("bush", w, side, off)
			_put("bunny", w - 60.0, side, off - 40.0)
		"mushrooms":
			var off := randf_range(220.0, 480.0)
			_put("tree", w, side, off)
			_put("mushroom", w - 70.0, side, off - 60.0)
			_put("mushroom", w - 30.0, side, off - 95.0, 0.8)
		"edge":
			# The edge of the forest: two or three trees close together.
			var off := randf_range(130.0, 260.0)
			for i in randi_range(3, 4):
				_put(_tree_kind(bi), w + float(i) * 125.0 - 190.0, side, off + randf_range(0.0, 220.0), randf_range(1.05, 1.3))
			if randf() < 0.4:
				_put("bush", w + 75.0, side, off - 40.0)
		"clearing":
			var off := randf_range(130.0, 260.0)
			_put("stump", w, side, off)
			_put("mushroom", w + 50.0, side, off - 30.0)
			_put("mushroom", w + 85.0, side, off + 10.0, 0.8)
			if randf() < 0.3:
				_put("hedgehog", w - 70.0, side, off - 20.0)
			_put(_tree_kind(bi), w - 40.0, side, off + 220.0, 1.2)
		"rocks":
			var off := randf_range(120.0, 400.0)
			_put("rock", w, side, off)
			_put("rock", w + 70.0, side, off + 50.0, 0.75)
		"pines":
			var off := randf_range(170.0, 450.0)
			_row("pine", w, side, off, randi_range(2, 3), 120.0, 1.1)
		"alpine":
			var off := randf_range(100.0, 240.0)
			_put("flowers", w, side, off)
			_put("flowers", w + 60.0, side, off + 30.0)
			_put("rock", w - 50.0, side, off + 40.0, 0.8)
		"beach":
			var off := randf_range(110.0, 200.0)
			_row("umbrella", w, side, off, randi_range(2, 3), 120.0)
		"reeds":
			_row("reeds", w, side, 165.0 if side > 0 else randf_range(80.0, 140.0), randi_range(2, 3), 45.0)
		"ducks":
			# A duck family swimming in a line: mum in front, ducklings behind.
			var off := randf_range(260.0, 520.0)
			var flip := randf() < 0.5
			for i in randi_range(3, 4):
				var d := _put("duck", w + float(i) * 42.0, side, off + float(i) * 6.0, 1.0 if i == 0 else 0.68)
				if not d.is_empty():
					d.flip = flip
		"homestead":
			# A cottage set back from the road, with its tree, garden and maybe a well and hens.
			var off := randf_range(280.0, 380.0)
			var at := 1.0 if randf() < 0.5 else -1.0
			_put("house", w, side, off, randf_range(1.0, 1.12))
			_put("tree" if randf() < 0.7 else "birch", w + at * 150.0, side, off + 40.0, 1.05)
			_put("flowers", w - at * 40.0, side, off - 130.0)
			var r := randf()
			if r < 0.2:
				_put("well", w - at * 130.0, side, off - 80.0)
			elif r < 0.5:
				_put("hen", w - at * 90.0, side, off - 110.0)
				_put("hen", w - at * 55.0, side, off - 140.0, 0.9)
			elif r < 0.7:
				_put("bush", w - at * 120.0, side, off - 60.0)
		"garden":
			var off := randf_range(170.0, 300.0)
			_row("sunflowers", w, side, off, 3, 55.0)
			if randf() < 0.5:
				_put("haystack", w + 160.0, side, off + 90.0)
		"orchard":
			var off := randf_range(220.0, 420.0)
			_put("tree", w, side, off)
			_put("tree", w + 140.0, side, off + 20.0)
			_put("tree", w + 70.0, side, off + 150.0)
		"sunrow":
			_row("sunflowers", w, side, randf_range(108.0, 128.0), 4, 62.0)
		"wheat":
			var off := randf_range(200.0, 420.0)
			_bunch("wheat", w, side, off, 3, 90.0, 60.0)
			if randf() < 0.4:
				_put("scarecrow", w, side, off + 10.0)
		"haybales":
			_row("haybale", w, side, randf_range(320.0, 620.0), 3, 115.0)
		"field_flowers":
			var off := randf_range(100.0, 260.0)
			_put("flowerbed", w, side, off)
			_put("flowers", w + 60.0, side, off - 20.0)
			for i in randi_range(0, 2):
				_put("butterfly", w + randf_range(-40.0, 60.0), side, off + randf_range(-20.0, 50.0))
		"field_tree":
			_put("tree", w, side, randf_range(1750.0, 2600.0), 1.3)
		"bench":
			_put("bench", w, side, 160.0)
			_put("flowers", w + 45.0, side, 150.0)
		"hydrant":
			_put("hydrant", w, side, 125.0)
		# --- further out -------------------------------------------------------
		"copse":
			_put("grove", w, side, randf_range(700.0, 1700.0))
		"lone_tree":
			_put(_tree_kind(bi), w, side, randf_range(650.0, 2200.0), randf_range(1.15, 1.35))
		"tree_row":
			# A windbreak: a line of trees along a field edge.
			_row(_tree_kind(bi), w, side, randf_range(900.0, 2400.0), randi_range(3, 4), 140.0, 1.15)
		"farmhouse":
			var off := randf_range(900.0, 1800.0)
			_put("house", w, side, off, 1.1)
			_put("tree", w + 160.0, side, off + 50.0, 1.2)
			_put("bush", w - 140.0, side, off - 40.0)
		"woods":
			var off := randf_range(520.0, 1000.0)
			_put("grove", w, side, off, 1.15)
			_put(_tree_kind(bi), w + 170.0, side, off + randf_range(250.0, 500.0), 1.25)
			_put(_tree_kind(bi), w - 190.0, side, off - randf_range(120.0, 260.0), 1.2)
			if randf() < 0.75:
				_put("grove", w - 120.0, side, off + randf_range(700.0, 1100.0), 1.2)
		"pine_group":
			var off := randf_range(700.0, 1900.0)
			_put("grove", w, side, off, 1.15)
			_put("pine", w + 160.0, side, off - 90.0, 1.2)
		"boulders":
			var off := randf_range(500.0, 1400.0)
			_put("boulder", w, side, off)
			_put("rock", w + 90.0, side, off - 70.0)
		"cabin":
			var off := randf_range(600.0, 1300.0)
			_put("cabin", w, side, off, 1.05)
			_put("pine", w + 150.0, side, off + 80.0, 1.25)
			_put("pine", w - 160.0, side, off + 140.0, 1.1)
		"waterfall":
			_put("waterfall", w, side, randf_range(900.0, 1500.0))
		"lake_house":
			var off := randf_range(700.0, 1400.0)
			_put("house", w, side, off, 1.1)
			_put("tree", w + 150.0, side, off + 60.0, 1.15)
		"boat":
			_put("boat", w, side, randf_range(500.0, 2600.0), randf_range(0.9, 1.2))
		"buoys":
			_row("buoy", w, side, randf_range(320.0, 480.0), 3, 140.0)
		"islet":
			var off := randf_range(700.0, 1600.0)
			_put("rock", w, side, off, 1.2)
			_put("duck", w + 80.0, side, off - 60.0)
		"orchard_far":
			var off := randf_range(700.0, 1700.0)
			for i in 4:
				_put("tree", w + float(i % 2) * 150.0, side, off + float(i / 2) * 170.0, 1.1)
		"haystacks":
			var off := randf_range(500.0, 1300.0)
			_put("haystack", w, side, off)
			_put("haystack", w + 170.0, side, off + 60.0, 0.9)
		"windmill":
			_put("windmill", w, side, randf_range(700.0, 1500.0))
		"pasture":
			_bunch("cow", w, side, randf_range(500.0, 1300.0), randi_range(3, 4), 170.0, 140.0)
		"flock":
			_bunch("sheep", w, side, randf_range(450.0, 1200.0), randi_range(4, 6), 130.0, 110.0, 0.95)
		"farmstead":
			var off := randf_range(900.0, 1600.0)
			_put("barn", w, side, off)
			_put("silo", w + 190.0, side, off + 70.0)
			_put("haybale", w - 160.0, side, off - 120.0)
			_put("tree", w + 360.0, side, off + 20.0, 1.2)
		"hay_far":
			var off := randf_range(700.0, 1700.0)
			for i in 4:
				_put("haybale", w + float(i % 2) * 180.0 + randf_range(-30.0, 30.0), side, off + float(i / 2) * 200.0)


# ---------------------------------------------------------------------------
# Perspective
# ---------------------------------------------------------------------------

func _scale_at(d: float) -> float:
	return 1.0 / maxf(0.02, 1.0 + d / DEPTH)


func _horizon() -> float:
	return vs.y * HORIZON


func _proj_y(d: float) -> float:
	var h := vs.y * HORIZON
	return h + (vs.y * CAR_Y - h) * _scale_at(d)


## x is a flat x at the hero's depth (where lanes are LANE_W apart); d is distance ahead.
func _proj(x: float, d: float) -> Vector2:
	var s := _scale_at(d)
	var cx := vs.x * 0.5
	var h := vs.y * HORIZON
	var t := maxf(0.0, 1.0 - s)
	return Vector2(cx + (x - cx) * s + cam * (1.0 - s) + bend * t * t, h + (vs.y * CAR_Y - h) * s)


## Screen x where the road meets the horizon (camera pan plus the full bend).
func _tip_x() -> float:
	return vs.x * 0.5 + cam + bend


## Road curvature at world position w, -1 (left) .. 1 (right): two slow sines with a dead zone,
## so there are straight stretches between the bends.
func _curve_at(w: float) -> float:
	if not is_nan(curve_force):
		return curve_force
	var r := 0.6 * sin(w * TAU / CURVE_L1) + 0.4 * sin(w * TAU / CURVE_L2 + 1.7)
	return signf(r) * smoothstep(CURVE_DEAD, 0.8, absf(r))


## Eases the visible bend toward the curve ahead and slides the backdrop by the curve under the hero.
func _update_bend(delta: float) -> void:
	var w := _world()
	var dw := w - bend_w
	bend_w = w
	if dw < 0.0 or dw > 2000.0:
		dw = 0.0
	var racing := car_ready and not picking
	bend_k = move_toward(bend_k, 1.0 if racing else CURVE_MENU, delta * 0.4)
	var target := BEND * vs.x * _curve_at(w + CURVE_LOOK) * bend_k
	bend = lerpf(bend, target, 1.0 - exp(-1.6 * delta))
	sway += _curve_at(w) * bend_k * dw * SWAY


func _item_screen(it: Dictionary) -> Vector2:
	var d := float(it.road_y) - road
	var s := _scale_at(d)
	return _proj(_lane_x(int(it.lane)), d) + Vector2(0, -STAR_LIFT * s)


# ---------------------------------------------------------------------------
# Sticker primitives. Inside a sticker, every shape is drawn twice: in the ink pass
# (inflated by ink_w, in INK) and in the colour pass. Translucent shapes skip the ink pass.
# ---------------------------------------------------------------------------

func _sticker(fn: Callable, pos: Vector2, rot: float, sc: Vector2, line: float) -> void:
	_imp_flush()
	sk_scale = (absf(sc.x) + absf(sc.y)) * 0.5
	draw_set_transform(base_off + pos, rot, sc)
	if line > 0.5:
		ink = true
		ink_w = line / maxf(0.01, (absf(sc.x) + absf(sc.y)) * 0.5)
		fn.call()
		ink = false
	fn.call()
	draw_set_transform(base_off, 0.0, Vector2.ONE)
	sk_scale = 1.0


func _c(p: Vector2, r: float, col: Color) -> void:
	if ink:
		if col.a > 0.85:
			_dot(p, r + ink_w, ink_col)
		return
	_dot(p, r, _g(col))


## Outline polygons are costly to build and most shapes repeat frame after frame (same points, same
## ink width), so they are remembered. Animated shapes just miss; the cache is dropped when it grows.
var ink_outline_cache: Dictionary = {}


func _ink_outline(pts: PackedVector2Array) -> Array:
	var key := Vector2i(hash(pts), int(round(ink_w * 64.0)))
	var hit: Variant = ink_outline_cache.get(key)
	if hit != null:
		return hit
	if ink_outline_cache.size() > 4096:
		ink_outline_cache.clear()
	var out := Geometry2D.offset_polygon(pts, ink_w, Geometry2D.JOIN_ROUND)
	ink_outline_cache[key] = out
	return out


func _poly(pts: PackedVector2Array, col: Color) -> void:
	var n := pts.size()
	var simple := n == 3 or (n == 4 and _convex4(pts))
	if ink:
		if col.a > 0.85:
			if simple:
				var ic := PackedColorArray([ink_col])
				for o in OUT8:
					draw_primitive(Transform2D(0.0, o * ink_w) * pts, ic, PackedVector2Array())
			else:
				for q: PackedVector2Array in _ink_outline(pts):
					draw_colored_polygon(q, ink_col)
		return
	if simple:
		draw_primitive(pts, PackedColorArray([_g(col)]), PackedVector2Array())
	else:
		draw_colored_polygon(pts, _g(col))


func _line(a: Vector2, b: Vector2, col: Color, w: float) -> void:
	if ink:
		if col.a > 0.85:
			draw_line(a, b, ink_col, w + ink_w * 2.0)
			_dot(a, w * 0.5 + ink_w, ink_col)
			_dot(b, w * 0.5 + ink_w, ink_col)
		return
	draw_line(a, b, _g(col), w)


func _arc(c: Vector2, r: float, a0: float, a1: float, col: Color, w: float) -> void:
	if ink:
		if col.a > 0.85:
			draw_arc(c, r, a0, a1, 18, ink_col, w + ink_w * 2.0)
		return
	draw_arc(c, r, a0, a1, 18, _g(col), w)


func _rect(r: Rect2, col: Color) -> void:
	if ink:
		if col.a > 0.85:
			draw_rect(r.grow(ink_w), ink_col)
		return
	draw_rect(r, _g(col))


func _rrect(r: Rect2, rad: float, col: Color) -> void:
	if ink:
		if col.a > 0.85:
			_rbox(r.grow(ink_w), rad + ink_w, ink_col)
		return
	var c := _g(col)
	if c.a < 0.99:
		draw_colored_polygon(_rrect_pts(r, rad), c)
	else:
		_rbox(r, rad, c)


func _ell(c: Vector2, rx: float, ry: float, col: Color) -> void:
	if ink:
		if col.a > 0.85:
			_oval(c, rx + ink_w, ry + ink_w, ink_col)
		return
	_oval(c, rx, ry, _g(col))


func _cap(a: Vector2, b: Vector2, r: float, col: Color) -> void:
	var rr := r
	var cc := _g(col)
	if ink:
		if col.a <= 0.85:
			return
		rr = r + ink_w
		cc = ink_col
	_dot(a, rr, cc)
	_dot(b, rr, cc)
	if a.distance_to(b) < 0.5:
		return
	draw_line(a, b, cc, rr * 2.0)


## Soft white disc texture: circles and ovals become cheap textured quads.
var dot_tex: ImageTexture


func _make_dot_tex() -> void:
	var n := 128
	var data := PackedByteArray()
	data.resize(n * n * 4)
	var c := float(n) * 0.5
	var i := 0
	for y in n:
		for x in n:
			var d := Vector2(float(x) + 0.5 - c, float(y) + 0.5 - c).length()
			data[i] = 255
			data[i + 1] = 255
			data[i + 2] = 255
			data[i + 3] = int(clampf(c - d, 0.0, 1.0) * 255.0)
			i += 4
	dot_tex = ImageTexture.create_from_image(Image.create_from_data(n, n, false, Image.FORMAT_RGBA8, data))


func _dot(p: Vector2, r: float, col: Color) -> void:
	if dot_tex == null:
		_make_dot_tex()
	draw_texture_rect(dot_tex, Rect2(p.x - r, p.y - r, r * 2.0, r * 2.0), false, col)


func _oval(c: Vector2, rx: float, ry: float, col: Color) -> void:
	if dot_tex == null:
		_make_dot_tex()
	draw_texture_rect(dot_tex, Rect2(c.x - rx, c.y - ry, rx * 2.0, ry * 2.0), false, col)


## Opaque rounded box from two rects and four discs (no polygon triangulation).
var sk_scale := 1.0


func _rbox(r: Rect2, rad: float, col: Color) -> void:
	var rd := clampf(rad, 0.0, minf(r.size.x, r.size.y) * 0.5)
	if rd * sk_scale < 1.2:
		draw_rect(r, col)
		return
	draw_rect(Rect2(r.position.x + rd, r.position.y, r.size.x - rd * 2.0, r.size.y), col)
	draw_rect(Rect2(r.position.x, r.position.y + rd, r.size.x, r.size.y - rd * 2.0), col)
	_dot(Vector2(r.position.x + rd, r.position.y + rd), rd, col)
	_dot(Vector2(r.end.x - rd, r.position.y + rd), rd, col)
	_dot(Vector2(r.position.x + rd, r.end.y - rd), rd, col)
	_dot(Vector2(r.end.x - rd, r.end.y - rd), rd, col)


func _convex4(p: PackedVector2Array) -> bool:
	var s0 := (p[1] - p[0]).cross(p[2] - p[1])
	var s1 := (p[2] - p[1]).cross(p[3] - p[2])
	var s2 := (p[3] - p[2]).cross(p[0] - p[3])
	var s3 := (p[0] - p[3]).cross(p[1] - p[0])
	return (s0 >= 0.0 and s1 >= 0.0 and s2 >= 0.0 and s3 >= 0.0) or (s0 <= 0.0 and s1 <= 0.0 and s2 <= 0.0 and s3 <= 0.0)


func _rrect_pts(r: Rect2, rad: float) -> PackedVector2Array:
	var lim := minf(r.size.x, r.size.y) * 0.5 - 0.5
	var rd := clampf(rad, 1.0, maxf(1.0, lim))
	var corners: Array[Vector2] = [
		Vector2(r.end.x - rd, r.position.y + rd), Vector2(r.end.x - rd, r.end.y - rd),
		Vector2(r.position.x + rd, r.end.y - rd), Vector2(r.position.x + rd, r.position.y + rd),
	]
	var pts := PackedVector2Array()
	for k in 4:
		var a0 := -PI * 0.5 + float(k) * PI * 0.5
		for j in 6:
			var a := a0 + float(j) / 5.0 * PI * 0.5
			pts.append(corners[k] + Vector2(cos(a), sin(a)) * rd)
	return pts


func _ell_pts(c: Vector2, rx: float, ry: float) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in 24:
		var a := TAU * float(i) / 24.0
		pts.append(c + Vector2(cos(a) * rx, sin(a) * ry))
	return pts


func _shadow(c: Vector2, rx: float, ry: float, alpha: float = 0.2) -> void:
	if rx < 0.5:
		return
	_oval(c, rx, ry, Color(0.13, 0.1, 0.22, alpha * (1.0 - fog_k)))


func _eyes(y: float, gap: float, r: float) -> void:
	for sx in [-1.0, 1.0]:
		var p := Vector2(gap * float(sx), y)
		_c(p, r, Color.WHITE)
		_c(p + Vector2(0, r * 0.12), r * 0.7, EYE)
		_c(p + Vector2(-r * 0.24, -r * 0.14), r * 0.3, Color.WHITE)
		_c(p + Vector2(r * 0.22, r * 0.34), r * 0.13, Color(1, 1, 1, 0.8))


func _smile(c: Vector2, r: float, w: float) -> void:
	_arc(c, r, 0.35, PI - 0.35, Color(EYE, 0.84), w)


func _blush(y: float, gap: float, r: float) -> void:
	_c(Vector2(-gap, y), r, Color(1, 0.45, 0.55, 0.42))
	_c(Vector2(gap, y), r, Color(1, 0.45, 0.55, 0.42))


func _paint(c: Color, live: bool) -> Color:
	if not live:
		return c
	return c.lerp(Color.WHITE, clampf(hurt_cd * 1.3, 0.0, 0.65))


func _paw(x: float, y: float, phase: float, r: float, color: Color) -> void:
	var dx := sin(anim * 2.0 + phase) * 7.0
	var p := Vector2(x + dx, y)
	_c(p, r, color)
	_c(p + Vector2(-r * 0.3, -r * 0.3), r * 0.3, Color(1, 1, 1, 0.35))


func _tire(p: Vector2, w: float, h: float) -> void:
	_rrect(Rect2(p.x - w * 0.5, p.y - h * 0.5, w, h), w * 0.42, TIRE)
	_rrect(Rect2(p.x - w * 0.22, p.y - h * 0.32, w * 0.44, h * 0.64), w * 0.2, Color("#6c6680"))
	if not ink:
		var off := fmod(anim * 6.0, h * 0.3)
		for i in 3:
			var ty := p.y - h * 0.45 + off + float(i) * h * 0.3
			if ty < p.y + h * 0.42:
				draw_line(Vector2(p.x - w * 0.5, ty), Vector2(p.x - w * 0.24, ty), Color(0, 0, 0, 0.25), 2.0)
				draw_line(Vector2(p.x + w * 0.24, ty), Vector2(p.x + w * 0.5, ty), Color(0, 0, 0, 0.25), 2.0)


var star_pts_cache: Dictionary = {}


func _star_pts(r: float, inner: float, off: Vector2 = Vector2.ZERO) -> PackedVector2Array:
	var key := Vector4(r, inner, off.x, off.y)
	var hit: Variant = star_pts_cache.get(key)
	if hit != null:
		return hit
	var pts := PackedVector2Array()
	for i in 10:
		var ang := float(i) * PI / 5.0 - PI / 2.0
		var rad := r if i % 2 == 0 else r * inner
		pts.append(off + Vector2(cos(ang), sin(ang)) * rad)
	if star_pts_cache.size() > 512:
		star_pts_cache.clear()
	star_pts_cache[key] = pts
	return pts


# ---------------------------------------------------------------------------
# Drawing: frame
# ---------------------------------------------------------------------------

func _draw() -> void:
	if star_sheet:
		_star_sheet_draw()
		return
	if impostor_mode:
		_imp_draw()
		return
	vs = _view()
	var view := vs
	if picking or not car_ready:
		_draw_menu(view)
		return
	var kick := Vector2(sin(shake_t), cos(shake_t * 1.3)) * shake_amp
	base_off = kick
	draw_set_transform(kick, 0.0, Vector2.ONE)
	_draw_world(true)
	_draw_speed_lines()
	var car_pos := Vector2(car_x + edge, _car_y())
	_draw_aura(car_pos)
	var lean := clampf((_lane_x(lane) - car_x) / LANE_W, -1.0, 1.0) * 0.2
	var tilt := lean + sin(wobble_t) * wobble * 0.32
	if _has_sprites(_hero()):
		_hero_shadow(_hero(), car_pos, HERO_SC, _hop())
		var loop := anim / TAU * (6.0 if bool(_hero().run) else 12.0)
		var flash := clampf(hurt_cd * 1.3, 0.0, 0.65) * 1.6
		_hero_sprite(_hero(), "back", int(loop), car_pos + Vector2(0, _hop()), HERO_SC, tilt * 0.6,
			Color(1.0 + flash, 1.0 + flash, 1.0 + flash) * _hero_light())
	else:
		var bob := absf(sin(anim * 2.0)) * -8.0 if bool(_hero().run) else 0.0
		_hero_shadow(_hero(), car_pos, HERO_SC, _hop() + bob)
		_sticker(_draw_hero.bind(_hero(), true), car_pos + Vector2(0, bob + _hop()), tilt, Vector2.ONE * HERO_SC, 4.0)
	base_off = Vector2.ZERO
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	_draw_weather()
	_draw_fx()
	if say_t > 0.0:
		_draw_bubble(car_pos + Vector2(0, -112.0 + _hop()), str(_hero().say), clampf(say_t / 0.3, 0.0, 1.0))
	_draw_hud(view)
	_draw_switch_hint(view)
	_draw_cheer(view)


## Shifts everything drawn next sideways by k * cam minus k^2 * sway (a backdrop parallax layer: the
## bend slides far layers more); _layer(0) undoes it. Layers draw from _lx0() to _lx1() in their own x.
func _layer(k: float) -> void:
	lay_sw = sway * k * k
	lay_sh = cam * k - lay_sw
	base_off = layer_root + Vector2(lay_sh, 0.0)
	draw_set_transform(base_off, 0.0, Vector2.ONE)


## Left / right end (in the current layer's x) of what a backdrop loop must cover, snapped to step.
func _lx0(step: float) -> float:
	return floorf((-PAR_M - lay_sh) / step) * step


func _lx1() -> float:
	return vs.x + PAR_M - lay_sh


## Layer x of a backdrop thing placed at x, wrapped so it always lands within m px past the screen edges.
func _wrap_x(x: float, m: float) -> float:
	return fposmod(x + lay_sh + m, vs.x + 2.0 * m) - m - lay_sh


func _draw_world(with_items: bool) -> void:
	fog_col = sky_bot_now
	_clear_fog()
	grading = true
	layer_root = base_off
	_draw_sky()
	_draw_hills()
	_layer(0.0)
	_draw_ground()
	_draw_haze()
	if with_items:
		_draw_beams()
	_draw_decor_all()
	_draw_fireflies()
	grading = false
	if with_items:
		_draw_items()


func _draw_sky() -> void:
	var h := _horizon()
	var my := h * 0.6
	draw_polygon(
		PackedVector2Array([Vector2(-30, -30), Vector2(vs.x + 30, -30), Vector2(vs.x + 30, my), Vector2(-30, my)]),
		PackedColorArray([sky_top_now, sky_top_now, sky_mid_now, sky_mid_now]))
	draw_polygon(
		PackedVector2Array([Vector2(-30, my), Vector2(vs.x + 30, my), Vector2(vs.x + 30, h + 4), Vector2(-30, h + 4)]),
		PackedColorArray([sky_mid_now, sky_mid_now, sky_bot_now, sky_bot_now]))
	var was := grading
	grading = false
	_layer(PAR_PEAKS)
	_draw_sky_stars(h)
	_draw_sun_moon(h)
	_layer(0.0)
	grading = was
	for i in 5:
		var span := vs.x + 360.0
		var x := fposmod(float(i) * 331.0 + clock * (8.0 + float(i) * 2.0) + cam * PAR_SKY - sway * PAR_SKY * PAR_SKY, span) - 180.0
		var y := 46.0 + float((i * 37) % 5) * 22.0
		var s := 0.55 + float((i * 53) % 4) * 0.14
		_sticker(_d_cloud, Vector2(x, y), 0.0, Vector2(s, s), 3.0)


func _draw_hills() -> void:
	var h := _horizon()
	var wm := _bw(B_MOUNT)
	if wm > 0.01:
		_layer(PAR_PEAKS)
		_draw_peaks(h, wm)
	_layer(PAR_FAR)
	var far := PackedVector2Array()
	var near := PackedVector2Array()
	var x0 := _lx0(20.0)
	var x := x0
	while x <= _lx1() + 20.0:
		far.append(Vector2(x, _hfar(x)))
		x += 20.0
	_fill_under(far, h + 6.0, _g(_tc("hill_far")))
	var wf := _bw(B_FOREST)
	if wf > 0.01:
		_treeline(true, wf)
	var wv := _bw(B_VILLAGE)
	if wv > 0.01:
		_far_village(wv)
	var wt := _bw(B_TOWN)
	if wt > 0.01:
		_skyline(h, wt)
	_layer(PAR_NEAR)
	x0 = _lx0(20.0)
	x = x0
	while x <= _lx1() + 20.0:
		near.append(Vector2(x, _hnear(x)))
		x += 20.0
	var near_line := near
	var hn := _g(_tc("hill_near"))
	# Little round trees on the near hills (wrapping round as the backdrop slides; none right behind the road's end).
	var wr := clampf(_bw(B_MEADOW) + 0.7 * (_bw(B_VILLAGE) + _bw(B_FARM) + _bw(B_LAKE)) + 0.4 * wm, 0.0, 1.0)
	if wr > 0.01:
		var tip := _tip_x() - lay_sh
		for i in 18:
			var tx := _wrap_x((float(i) - 1.5) / 14.0 * vs.x + sin(float(i) * 7.3) * 30.0, vs.x / 7.0)
			var ta := wr * (1.0 - lake_w * smoothstep(vs.x * 0.5, vs.x * 0.62, tx - lay_sw))
			ta *= smoothstep(95.0, 140.0, absf(tx - tip))
			if ta < 0.02:
				continue
			var ty := _hnear(tx) + 4.0
			var tr := 9.0 + float(i % 3) * 3.0
			draw_circle(Vector2(tx, ty - tr), tr + 2.0, Color(hn.darkened(0.25), ta))
			draw_circle(Vector2(tx, ty - tr), tr, Color(_g(_leaf(i % 3).lerp(_tc("hill_near"), 0.35)), ta))
	var wfa := _bw(B_FARM)
	if wfa > 0.01:
		_far_farm(wfa)
	_fill_under(near, h + 6.0, hn)
	if wf > 0.01:
		_treeline(false, wf)
	if wfa > 0.01:
		var furrow := Color(hn.darkened(0.12), 0.6 * wfa)
		for j in 3:
			var line := PackedVector2Array()
			for p in near_line:
				line.append(p + Vector2(0, 7.0 + 7.0 * float(j)))
			draw_polyline(line, furrow, 2.0)
	if wv > 0.01:
		_far_windmill(wv)
	if lake_w > 0.01:
		var wc := _g(_tc("water"))
		wc.a = lake_w
		draw_rect(Rect2(vs.x * 0.56 + lay_sw, h - 3.0, vs.x * 0.44 + PAR_M + absf(cam), 9.0), wc)
		var sail := Color(_g(Color.WHITE), lake_w)
		for sx: float in [0.7, 0.86]:
			var sp := Vector2(vs.x * sx + lay_sw + sin(clock * 0.2 + sx * 9.0) * 20.0, h - 2.0)
			draw_colored_polygon(PackedVector2Array([sp, sp + Vector2(8, 0), sp + Vector2(1, -13)]), sail)
	_layer(0.0)


func _draw_haze() -> void:
	var h := _horizon()
	var c := sky_bot_now
	var c0 := Color(c, 0.0)
	var c1 := Color(c, 0.86 - 0.16 * night)
	draw_polygon(
		PackedVector2Array([Vector2(-30, h - 46), Vector2(vs.x + 30, h - 46), Vector2(vs.x + 30, h), Vector2(-30, h)]),
		PackedColorArray([c0, c0, c1, c1]))
	# Ground fog: the same curve as the object fog, sampled along the depth, so the road,
	# fields and rivers dissolve into the haze exactly where the trees and stars do.
	var pts := PackedVector2Array()
	var cols := PackedColorArray()
	var dists: Array[float] = [FOG_FAR + 2000.0, FOG_FAR, 5200.0, 4400.0, 3700.0, 3100.0, 2700.0, FOG_NEAR]
	for i in dists.size() - 1:
		var da := dists[i]
		var db := dists[i + 1]
		var ya := h if i == 0 else _proj_y(da)
		var yb := _proj_y(db)
		var ca := Color(c, _fog_at(da) * c1.a)
		var cb := Color(c, _fog_at(db) * c1.a)
		draw_polygon(
			PackedVector2Array([Vector2(-30, ya), Vector2(vs.x + 30, ya), Vector2(vs.x + 30, yb), Vector2(-30, yb)]),
			PackedColorArray([ca, ca, cb, cb]))


func _quad(xa: float, xb: float, d0: float, d1: float, col: Color) -> void:
	if d1 - d0 > SEG * 1.5 and absf(bend) > 0.5 and bend_ds.size() > 1:
		_strip(xa, xb, d0, d1, col)
		return
	draw_primitive(PackedVector2Array([_proj(xa, d0), _proj(xb, d0), _proj(xb, d1), _proj(xa, d1)]), PackedColorArray([col]), PackedVector2Array())


## A long ground quad on a bent road: split at bend_ds so it follows the curve, drawn in one call.
func _strip(xa: float, xb: float, d0: float, d1: float, col: Color) -> void:
	var pts := PackedVector2Array([_proj(xa, d0), _proj(xb, d0)])
	for d in bend_ds:
		if d <= d0 + 1.0:
			continue
		if d >= d1 - 1.0:
			break
		pts.append(_proj(xa, d))
		pts.append(_proj(xb, d))
	pts.append(_proj(xa, d1))
	pts.append(_proj(xb, d1))
	var n := int(pts.size() * 0.5) - 1
	if not strip_idx.has(n):
		var idx := PackedInt32Array()
		for i in n:
			var j := i * 2
			idx.append_array(PackedInt32Array([j, j + 1, j + 3, j, j + 3, j + 2]))
		strip_idx[n] = idx
	RenderingServer.canvas_item_add_triangle_array(get_canvas_item(), strip_idx[n], pts, PackedColorArray([col]))


func _draw_ground() -> void:
	var h := _horizon()
	var run := bool(_hero().run)
	var w := _world()
	var base_i := int(floor(w / SEG))
	var phase := w - float(base_i) * SEG
	var b := _road_bounds()
	var g2 := _g(_tc("ground2"))
	var verge := _g(_tc("verge"))
	var road_a := _g(Color("#f2dba6") if run else Color("#5f6878"))
	var road_b := _g(Color("#ebd197") if run else Color("#677181"))
	var edge_a := _g(Color("#d9b36f") if run else Color("#ff5d6c"))
	var edge_b := _g(Color("#cfa864") if run else Color("#fff7f0"))
	var dash := _g(Color("#c99f5d") if run else Color("#fff4b8"))
	road_cols = [road_a, road_b, edge_a, edge_b, dash]
	draw_rect(Rect2(-30, h, vs.x + 60, vs.y - h + 60), _g(_tc("ground")))
	var n := -1
	var d0 := -SEG - phase
	var last := d0
	# Segment ends the long ground strips are split at: every end while they are tall, then sparser.
	bend_ds.clear()
	var s_mark := 99.0
	var bent := absf(bend) > 0.5
	while n < 300:
		var d1 := d0 + SEG
		var y0 := _proj_y(d0)
		var y1 := _proj_y(d1)
		var even := posmod(base_i + n, 2) == 0
		if not even:
			draw_rect(Rect2(-30, y1, vs.x + 60, y0 - y1), g2)
		# On a bend, tall segments ahead of the hero are drawn in two halves so the road edge stays round.
		var parts := 2 if bent and y0 - y1 > 50.0 and d1 > 0.0 else 1
		for q in parts:
			var qa := d0 + SEG * float(q) / float(parts)
			var qb := d0 + SEG * float(q + 1) / float(parts)
			var sq := _scale_at(qa)
			if s_mark - sq >= 0.06:
				bend_ds.append(qa)
				s_mark = sq
			_quad(b.x - VERGE, b.x, qa, qb, verge)
			_quad(b.y, b.y + VERGE, qa, qb, verge)
			_quad(b.x, b.y, qa, qb, road_a if even else road_b)
			_quad(b.x, b.x + KERB, qa, qb, edge_a if even else edge_b)
			_quad(b.y - KERB, b.y, qa, qb, edge_a if even else edge_b)
		for i in range(1, LANES):
			var lx := (_lane_x(i - 1) + _lane_x(i)) * 0.5
			if run:
				for j in 2:
					var pd := d0 + SEG * (0.25 + 0.5 * float(j))
					var s := _scale_at(pd)
					var pp := _proj(lx + (8.0 if (base_i + n + j) % 2 == 0 else -8.0), pd)
					draw_colored_polygon(_ell_pts(pp, 9.0 * s, 4.5 * s), dash)
			elif even:
				_quad(lx - 7.0, lx + 7.0, d0 + SEG * 0.12, d0 + SEG * 0.78, dash)
		last = d1
		if y0 - y1 < 1.2:
			break
		d0 = d1
		n += 1
	bend_ds.append(last)
	for st: float in [0.06, 0.035, 0.018, 0.008]:
		var dt := DEPTH * (1.0 / st - 1.0)
		if dt > last:
			bend_ds.append(dt)
	var tip := Vector2(_tip_x(), h)
	draw_colored_polygon(PackedVector2Array([_proj(b.x - VERGE, last), _proj(b.y + VERGE, last), tip]), verge)
	draw_colored_polygon(PackedVector2Array([_proj(b.x, last), _proj(b.y, last), tip]), road_a)
	_draw_biome_ground(w, -SEG - phase, b)
	_draw_rivers(w, -SEG - phase, b, run)
	_draw_tufts(w, b)


func _draw_decor_all() -> void:
	var w := _world()
	var b := _road_bounds()
	var winter := _season() == "snow"
	draw_list.clear()
	# Cull before sorting: lost in the fog, or off the side of the screen (same test as _draw_thing,
	# with room for a grove's spread), so the sort and the draw only see what can show.
	var fog_end := FOG_NEAR + (FOG_FAR - FOG_NEAR) * 0.93
	for pool: Array[Dictionary] in [decor]:
		for d in pool:
			var dist := float(d.w) - w
			if dist < -250.0 or dist > fog_end or str(d.kind) == "":
				continue
			var sd := int(d.side)
			if sd != 0:
				var sc := _scale_at(dist) * float(d.get("s", 1.0))
				var px := _proj(b.x - float(d.off) if sd < 0 else b.y + float(d.off), dist).x
				var m := 420.0 * sc
				if px < -m or px > vs.x + m:
					continue
			draw_list.append(d)
	_rhythm(draw_list, w)
	draw_list.sort_custom(func(p: Dictionary, q: Dictionary) -> bool: return float(p.w) > float(q.w))
	imp_defer = true
	for d in draw_list:
		_set_fog(float(d.w) - w)
		if fog_k > 0.985:
			continue
		imp_stretch = 1.4 if d.has("far") else 1.0
		_draw_thing(d, w, b, winter)
	_imp_flush()
	imp_defer = false
	imp_stretch = 1.0
	_clear_fog()


func _draw_items() -> void:
	var car_pos := Vector2(car_x + edge, _car_y())
	items.sort_custom(func(p: Dictionary, q: Dictionary) -> bool: return float(p.road_y) > float(q.road_y))
	for it in items:
		var d := float(it.road_y) - road
		if d > VIEW_DIST:
			continue
		var s := _scale_at(d)
		var g := _proj(_lane_x(int(it.lane)), d)
		if g.y > vs.y + 120.0:
			continue
		var kind := str(it.kind)
		_set_fog(d)
		if it.has("ob"):
			_draw_ob(it, d)
			continue
		# Raw glow dots bypass _g(), so fade them into the haze by hand.
		var clear := 1.0 - fog_k
		var pull := float(it.get("pull", 0.0))
		var bob := sin(clock * 3.0 + float(it.road_y) * 0.013) * 6.0
		var p := g + Vector2(0, (-STAR_LIFT + bob) * s)
		var sc := s
		if pull > 0.0:
			p = p.lerp(car_pos + Vector2(0, -40), pull * pull)
			sc = lerpf(s, 0.7, pull)
		else:
			_shadow(g, 24.0 * s, 7.0 * s, 0.16)
		var wob := sin(clock * 2.2 + float(it.lane) * 1.7) * 0.14
		if kind == "rainbow":
			var hue := fmod(clock * 0.5, 1.0)
			_dot(p, STAR_R * 1.9 * sc, Color.from_hsv(hue, 0.5, 1.0, 0.16 * clear))
			_dot(p, STAR_R * 1.4 * sc, Color.from_hsv(fmod(hue + 0.3, 1.0), 0.5, 1.0, 0.24 * clear))
			_sticker(_d_rainbow.bind(STAR_R * 1.18), p, wob, Vector2(sc, sc), 4.2 * sc)
		else:
			if night > 0.05:
				_dot(p, STAR_R * 2.4 * sc, Color(1, 0.85, 0.3, 0.16 * night * clear))
			var halo := Color(1, 1, 0.85, 0.22).lerp(Color(1, 0.9, 0.45, 0.4), night)
			halo.a *= clear
			_dot(p, STAR_R * (1.25 + 0.4 * night) * sc, halo)
			if star_tex.is_empty():
				_sticker(_d_star.bind(STAR_R, true), p, wob, Vector2(sc, sc), 4.2 * sc)
			else:
				_star_blit(p, wob, sc)
			var tw := 0.5 + 0.5 * sin(clock * 5.0 + float(it.road_y))
			if tw > 0.55:
				_sparkle(p + Vector2(STAR_R * 0.9, -STAR_R * 0.8) * sc, 9.0 * sc * tw, Color(1, 1, 1, 0.9 * clear))
	_clear_fog()
	_draw_ob_fx()


## Wind streaks rushing out of the vanishing point when going fast.
func _draw_speed_lines() -> void:
	var k := smoothstep(0.3, 1.0, _speed01())
	if k <= 0.01:
		return
	var vp := Vector2(_tip_x(), _horizon() + 10.0)
	var reach := vs.x * 0.75
	for i in 22:
		var hs := _hash(i * 7 + 3)
		var side := -1.0 if i % 2 == 0 else 1.0
		# Fan out above the road on both sides: from slightly upward to well down the verge.
		var ang := lerpf(-0.22, 0.48, hs)
		var dir := Vector2(cos(ang) * side, sin(ang))
		var t := fmod(clock * (0.9 + 1.6 * k) * (0.8 + 0.4 * _hash(i + 40)) + _hash(i + 90), 1.0)
		var r0 := lerpf(0.3, 1.1, t * t) * reach
		var ln := (60.0 + 260.0 * k) * (0.3 + t)
		var a := k * sin(t * PI) * 0.4
		var w := 3.0 + 7.0 * t * k
		var p0 := vp + dir * r0
		var p1 := vp + dir * (r0 + ln)
		draw_line(p0, p1, Color(1, 1, 1, a * 0.5), w * 1.8)
		draw_line(p0, p1, Color(1, 1, 1, a), w * 0.6)


func _sparkle(c: Vector2, r: float, col: Color) -> void:
	if r < 0.8:
		return
	var t := r * 0.28
	draw_colored_polygon(PackedVector2Array([
		c + Vector2(0, -r), c + Vector2(t, -t), c + Vector2(r, 0), c + Vector2(t, t),
		c + Vector2(0, r), c + Vector2(-t, t), c + Vector2(-r, 0), c + Vector2(-t, -t),
	]), col)


func _draw_aura(c: Vector2) -> void:
	if magnet_t <= 0.0:
		return
	if magnet_t < 1.5 and fmod(magnet_t, 0.3) > 0.18:
		return
	var center := c + Vector2(0, -6)
	draw_circle(center, 92.0, Color(1, 1, 1, 0.14))
	draw_arc(center, 84.0, 0.0, TAU, 48, Color(INK, 0.85), 16.0, true)
	for s in 6:
		var a0 := shown * 2.5 + float(s) * TAU / 6.0
		draw_arc(center, 84.0, a0, a0 + TAU / 6.0 + 0.02, 10, Color.from_hsv(float(s) / 6.0, 0.7, 1.0), 10.0, true)
	for i in 4:
		var a := -shown * 3.0 + float(i) * TAU / 4.0
		_sparkle(center + Vector2(cos(a), sin(a)) * 104.0, 9.0, Color(1, 1, 1, 0.9))


func _hero_shadow(h: Dictionary, at: Vector2, sc: float, lift: float) -> void:
	var k := clampf(1.0 + lift / 80.0, 0.6, 1.0)
	if _has_sprites(h):
		var g := at + Vector2(0, SPRITE_GROUND * sc)
		if bool(h.run) or bool(h.get("tall", false)):
			_shadow(g, 50.0 * sc * k, 14.0 * sc * k, 0.24)
		else:
			_shadow(g + Vector2(0, -4.0 * sc), 72.0 * sc * k, 20.0 * sc * k, 0.24)
		return
	if bool(h.run):
		_shadow(at + Vector2(0, 40.0 * sc), 40.0 * sc * k, 12.0 * sc * k, 0.22)
	else:
		_shadow(at + Vector2(5.0 * sc, 12.0 * sc), 50.0 * sc * k, 72.0 * sc * k, 0.2)


# ---------------------------------------------------------------------------
# Sky stickers
# ---------------------------------------------------------------------------

func _d_sun() -> void:
	for i in 10:
		var a := clock * 0.3 + float(i) * TAU / 10.0
		var dir := Vector2(cos(a), sin(a))
		var side := dir.orthogonal() * 9.0
		_poly(PackedVector2Array([dir * 44.0 + side, dir * 62.0, dir * 44.0 - side]), Color("#ffc93a"))
	_c(Vector2.ZERO, 42.0, Color("#ffd84a"))
	_c(Vector2(0, 4), 36.0, Color("#ffe470"))
	_c(Vector2(-16, -18), 9.0, Color(1, 1, 1, 0.55))
	_arc(Vector2(-13, -2), 6.0, PI + 0.4, TAU - 0.4, EYE, 3.5)
	_arc(Vector2(13, -2), 6.0, PI + 0.4, TAU - 0.4, EYE, 3.5)
	_smile(Vector2(0, 6), 12.0, 3.5)
	_blush(10.0, 24.0, 6.0)


func _d_cloud() -> void:
	_c(Vector2(-38, 8), 22.0, Color.WHITE)
	_c(Vector2(-12, -6), 30.0, Color.WHITE)
	_c(Vector2(22, -2), 26.0, Color.WHITE)
	_c(Vector2(46, 10), 18.0, Color.WHITE)
	_rrect(Rect2(-58, 4, 120, 26), 13.0, Color.WHITE)
	if not ink:
		_fill(_rrect_pts(Rect2(-54, 18, 112, 12), 6.0), _g(Color("#e2efff")))
		_dot(Vector2(-20, -18), 8.0, Color(1, 1, 1, 0.9))


# ---------------------------------------------------------------------------
# Roadside stickers (origin = the point that stands on the ground)
# ---------------------------------------------------------------------------

func _d_tree(tint: int) -> void:
	_rrect(Rect2(-8, -46, 16, 48), 6.0, Color("#9b6a43"))
	_c(Vector2(0, -78), 36.0, _leaf(0))
	_c(Vector2(-24, -58), 23.0, _leaf(1))
	_c(Vector2(24, -56), 22.0, _leaf(1))
	_c(Vector2(-4, -100), 22.0, _leaf(2))
	_c(Vector2(10, -84), 18.0, _leaf(2))
	if ink:
		return
	_dot(Vector2(-14, -96), 9.0, Color(1, 1, 1, 0.3))
	if _season() == "snow":
		_snowtop(Vector2(-4, -100), 22.0)
		_snowtop(Vector2(0, -78), 36.0)
	if _season() == "" and tint % 2 == 0:
		for q in [Vector2(-20, -66), Vector2(16, -74), Vector2(2, -56), Vector2(-6, -88)]:
			_dot(q, 5.0, _g(Color("#ff4d5a")))
			_dot(q + Vector2(-1.5, -1.5), 1.6, Color(1, 1, 1, 0.7))


func _d_pine(winter: bool) -> void:
	_rect(Rect2(-6, -16, 12, 18), Color("#8a5a36"))
	var tiers: Array[Vector3] = [Vector3(38, -12, 54), Vector3(31, -42, 48), Vector3(23, -70, 42)]
	var dark := Color("#2f8f5b")
	var light := Color("#46ad70")
	for t in tiers:
		_poly(PackedVector2Array([Vector2(-t.x, t.y), Vector2(t.x, t.y), Vector2(0, t.y - t.z)]), dark)
	if ink:
		return
	for t in tiers:
		_fill(PackedVector2Array([
			Vector2(-t.x * 0.15, t.y - 4.0), Vector2(t.x * 0.75, t.y - 4.0), Vector2(0, t.y - t.z + 6.0),
		]), _g(light))
		if winter:
			_fill(PackedVector2Array([
				Vector2(-t.x * 0.42, t.y - t.z * 0.55), Vector2(t.x * 0.42, t.y - t.z * 0.55), Vector2(0, t.y - t.z),
			]), _g(Color.WHITE))


func _d_bush(tint: int) -> void:
	_c(Vector2(0, -20), 22.0, _leaf(0))
	_c(Vector2(-18, -12), 16.0, _leaf(1))
	_c(Vector2(18, -12), 16.0, _leaf(1))
	_c(Vector2(-4, -32), 12.0, _leaf(2))
	_rrect(Rect2(-32, -14, 64, 16), 8.0, _leaf(1))
	if ink:
		return
	_dot(Vector2(-8, -30), 5.0, Color(1, 1, 1, 0.3))
	if _season() == "snow":
		return
	var berry := Color("#ff6b9a") if tint % 2 == 0 else Color("#ffe14a")
	for q in [Vector2(-10, -18), Vector2(8, -24), Vector2(14, -10), Vector2(-20, -8)]:
		_dot(q, 3.6, _g(berry))


func _d_flowers(tint: int) -> void:
	var colors: Array[Color] = [
		Color("#ff6b9a"), Color("#ffe14a"), Color("#c084fc"), Color("#ff8a5b"), Color("#ffffff"),
	]
	var spots: Array[Vector2] = [Vector2(-16, -22), Vector2(12, -30), Vector2(2, -14)]
	for k in spots.size():
		var p := spots[k]
		var petal := colors[(tint + k) % colors.size()]
		_line(Vector2(p.x, 0), p, Color("#3d9a4c"), 3.0)
		for i in 5:
			var ang := float(i) * TAU / 5.0 - PI / 2.0
			_c(p + Vector2(cos(ang), sin(ang)) * 7.0, 5.0, petal)
		_c(p, 4.0, Color("#ffd23f"))
	_ell(Vector2(-6, -3), 10.0, 4.0, Color("#4fb05a"))
	_ell(Vector2(10, -3), 9.0, 4.0, Color("#4fb05a"))


func _d_mushroom() -> void:
	_rrect(Rect2(-7, -20, 14, 22), 6.0, Color("#fff4e6"))
	var cap := PackedVector2Array()
	for i in 13:
		var a := PI + float(i) * PI / 12.0
		cap.append(Vector2(cos(a) * 20.0, -18.0 + sin(a) * 18.0))
	_poly(cap, Color("#ff4d5a"))
	if ink:
		return
	_dot(Vector2(-8, -26), 3.6, _g(Color.WHITE))
	_dot(Vector2(6, -30), 3.0, _g(Color.WHITE))
	_dot(Vector2(11, -22), 2.4, _g(Color.WHITE))
	_dot(Vector2(-3, -10), 1.6, EYE)
	_dot(Vector2(3, -10), 1.6, EYE)


func _d_rock(winter: bool) -> void:
	_c(Vector2(-4, -12), 16.0, Color("#aab6c4"))
	_c(Vector2(10, -8), 12.0, Color("#c3cdd8"))
	_rrect(Rect2(-22, -10, 44, 12), 6.0, Color("#aab6c4"))
	if ink:
		return
	_dot(Vector2(-10, -18), 4.5, Color(1, 1, 1, 0.5))
	if winter:
		_oval(Vector2(-3, -24), 13.0, 6.0, _g(Color.WHITE))


func _d_house(tint: int, winter: bool) -> void:
	var walls: Array[Color] = [Color("#fff1d6"), Color("#ffe0e6"), Color("#e2f1ff"), Color("#fff6b8"), Color("#e8ffe0")]
	var roofs: Array[Color] = [Color("#ff5d5d"), Color("#4a90e2"), Color("#ff8a3d"), Color("#8e6bd8"), Color("#e84a7f")]
	_rect(Rect2(18, -96, 12, 30), Color("#a0705a"))
	_rect(Rect2(-36, -56, 72, 56), walls[tint % walls.size()])
	_poly(PackedVector2Array([Vector2(-46, -52), Vector2(46, -52), Vector2(0, -96)]), roofs[tint % roofs.size()])
	_rrect(Rect2(-9, -30, 18, 30), 6.0, Color("#b67a4f"))
	_win(Rect2(-30, -42, 16, 16), 3.0, tint * 3 + 1)
	_win(Rect2(14, -42, 16, 16), 3.0, tint * 3 + 2)
	if ink:
		return
	_dot(Vector2(5, -15), 2.0, _g(Color("#ffd23f")))
	if winter:
		_fill(PackedVector2Array([
			Vector2(-30, -60), Vector2(30, -60), Vector2(0, -92),
		]), _g(Color.WHITE))
	elif tint % 2 == 1:
		for i in 3:
			var t := fmod(clock * 0.45 + float(i) / 3.0, 1.0)
			_dot(Vector2(24.0 + t * 14.0, -100.0 - t * 48.0), 4.0 + t * 8.0, Color(1, 1, 1, 0.5 * (1.0 - t)))


func _d_snowman() -> void:
	_c(Vector2(0, -18), 19.0, Color.WHITE)
	_c(Vector2(0, -46), 14.0, Color("#f8fbff"))
	_rrect(Rect2(-13, -36, 26, 7), 3.0, Color("#ff4d5a"))
	_rrect(Rect2(6, -36, 7, 18), 3.0, Color("#ff4d5a"))
	_rrect(Rect2(-10, -66, 20, 8), 2.0, Color("#3b3548"))
	_rrect(Rect2(-7, -80, 14, 16), 2.0, Color("#3b3548"))
	if ink:
		return
	_dot(Vector2(-5, -49), 2.2, EYE)
	_dot(Vector2(5, -49), 2.2, EYE)
	_fill(PackedVector2Array([Vector2(0, -46), Vector2(0, -41), Vector2(12, -43)]), _g(Color("#ff8a2a")))
	_dot(Vector2(0, -22), 2.2, EYE)
	_dot(Vector2(0, -12), 2.2, EYE)


func _d_butterfly(tint: int, phase: float) -> void:
	var flap := absf(sin(clock * 9.0 + phase)) * 0.7 + 0.3
	var y := -54.0 + sin(clock * 2.0 + phase) * 8.0
	var col := Color("#ff6b9a") if tint % 2 == 0 else Color("#8d6bff")
	_ell(Vector2(-12.0 * flap, y - 6), 13.0 * flap, 11.0, col)
	_ell(Vector2(12.0 * flap, y - 6), 13.0 * flap, 11.0, col)
	_ell(Vector2(-9.0 * flap, y + 8), 9.0 * flap, 8.0, col.lightened(0.2))
	_ell(Vector2(9.0 * flap, y + 8), 9.0 * flap, 8.0, col.lightened(0.2))
	_cap(Vector2(0, y - 10), Vector2(0, y + 12), 3.0, Color("#3b3548"))


# ---------------------------------------------------------------------------
# Item stickers
# ---------------------------------------------------------------------------

func _d_star(r: float, face: bool) -> void:
	_poly(_star_pts(r, 0.56), Color("#ffb21f"))
	_poly(_star_pts(r * 0.8, 0.56, Vector2(0, -r * 0.06)), Color("#ffde45"))
	if ink:
		return
	draw_colored_polygon(_star_pts(r * 0.3, 0.56, Vector2(-r * 0.22, -r * 0.3)), Color(1, 1, 1, 0.55))
	if face:
		_star_face(r)


func _star_face(r: float) -> void:
	var e := r * 0.1
	for sx in [-1.0, 1.0]:
		var p := Vector2(r * 0.19 * float(sx), -r * 0.02)
		_dot(p, e, EYE)
		_dot(p + Vector2(-e * 0.35, -e * 0.35), e * 0.4, Color.WHITE)
	draw_arc(Vector2(0, r * 0.1), r * 0.12, 0.3, PI - 0.3, 10, EYE, maxf(1.0, r * 0.055))
	_dot(Vector2(-r * 0.36, r * 0.12), r * 0.08, Color(1, 0.45, 0.5, 0.5))
	_dot(Vector2(r * 0.36, r * 0.12), r * 0.08, Color(1, 0.45, 0.5, 0.5))


func _d_rainbow(r: float) -> void:
	var h0 := fmod(clock * 0.5, 1.0)
	for i in 6:
		var a := clock * 2.0 + float(i) * TAU / 6.0
		_c(Vector2(cos(a), sin(a)) * r * 1.3, r * 0.12, Color.from_hsv(float(i) / 6.0, 0.6, 1.0))
	_poly(_star_pts(r, 0.56), Color.from_hsv(h0, 0.72, 1.0))
	_poly(_star_pts(r * 0.74, 0.56), Color.from_hsv(fmod(h0 + 0.33, 1.0), 0.6, 1.0))
	_poly(_star_pts(r * 0.46, 0.56), Color.from_hsv(fmod(h0 + 0.66, 1.0), 0.45, 1.0))
	if ink:
		return
	_star_face(r)


func _d_cone() -> void:
	_rrect(Rect2(-26, -12, 52, 14), 5.0, Color("#e8641a"))
	_poly(PackedVector2Array([Vector2(-18, -10), Vector2(18, -10), Vector2(6, -62), Vector2(-6, -62)]), Color("#ff8a2a"))
	_c(Vector2(0, -62), 6.0, Color("#ff8a2a"))
	_poly(PackedVector2Array([Vector2(-15, -22), Vector2(15, -22), Vector2(12, -34), Vector2(-12, -34)]), Color("#fff8ee"))
	_poly(PackedVector2Array([Vector2(-10, -44), Vector2(10, -44), Vector2(8, -52), Vector2(-8, -52)]), Color("#fff8ee"))
	if not ink:
		draw_line(Vector2(-7, -14), Vector2(-3, -56), Color(1, 1, 1, 0.45), 3.0)


# ---------------------------------------------------------------------------
# Heroes (origin = centre; vehicles seen from above, the rest stand facing us)
# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# Hero sprites, pre-rendered in Blender (art/blender -> assets/heroes/<id>/).
# "back" frames are the driving / running loop, "front" frames the menu idle loop.
# Heroes without sprites fall back to the hand-drawn stickers below.
# ---------------------------------------------------------------------------

func _tex(path: String) -> Texture2D:
	var img: Image = null
	if ResourceLoader.exists(path):
		var t := load(path) as Texture2D
		if t != null:
			img = t.get_image()
	if img == null and FileAccess.file_exists(path):
		img = Image.load_from_file(ProjectSettings.globalize_path(path))
	if img == null or img.is_empty():
		return null
	if img.is_compressed():
		img.decompress()
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _hero_frames(id: String, view: String) -> Array:
	var key := id + "/" + view
	if sprites.has(key):
		return sprites[key]
	var list: Array = []
	for i in 32:
		var t := _tex("res://assets/heroes/%s/%s_%d.png" % [id, view, i])
		if t == null:
			break
		list.append(t)
	sprites[key] = list
	return list


func _has_sprites(h: Dictionary) -> bool:
	return not _hero_frames(str(h.id), "front").is_empty()


## Normalised (0..1) sprite position of the ground point under the hero.
func _hero_anchor(id: String, view: String) -> Vector2:
	var key := id + "/meta"
	if not sprites.has(key):
		var meta: Dictionary = {}
		var f := FileAccess.open("res://assets/heroes/%s/meta.json" % id, FileAccess.READ)
		if f != null:
			var parsed: Variant = JSON.parse_string(f.get_as_text())
			if parsed is Dictionary:
				meta = parsed
		sprites[key] = meta
	var m: Dictionary = sprites[key]
	var res: float = float(m.get("res", 384.0))
	var views: Dictionary = m.get("views", {})
	var v: Dictionary = views.get(view, {})
	var a: Array = v.get("anchor", [res * 0.5, res * 0.8])
	return Vector2(float(a[0]), float(a[1])) / res


## Draws a hero sprite. `at` and `sc` mean the same as for the old stickers (hero centre and
## scale); the sprite's ground point lands SPRITE_GROUND * sc below `at`.
func _hero_sprite(h: Dictionary, view: String, frame: int, at: Vector2, sc: float, rot: float, tint: Color) -> bool:
	var id := str(h.id)
	var frames := _hero_frames(id, view)
	if frames.is_empty():
		return false
	var tex: Texture2D = frames[posmod(frame, frames.size())]
	var size := SPRITE_PX
	var a := _hero_anchor(id, view) * size
	var s := sc * (RUNNER_BOOST if bool(h.run) and sc > 0.5 else 1.0)
	draw_set_transform(base_off + at + Vector2(0, SPRITE_GROUND * sc), rot, Vector2(s, s))
	draw_texture_rect(tex, Rect2(-a, Vector2(size, size)), false, tint)
	draw_set_transform(base_off, 0.0, Vector2.ONE)
	return true


## Small hero picture centred in a round badge at `c`; k scales it.
func _hero_icon(h: Dictionary, c: Vector2, k: float) -> bool:
	var tall := bool(h.run) or bool(h.get("tall", false)) or str(h.id) == "bike"
	var sc := ICON_SC * k * (0.78 if tall else 1.0)
	var lift := (6.0 if tall else -14.0) * k
	return _hero_sprite(h, "front", 0, c + Vector2(0, lift), sc, 0.0, Color.WHITE)


func _front_frame() -> int:
	return int(clock * 3.0)


## Colour multiplier for hero sprites (lets the world's lighting tint them a little).
func _hero_light() -> Color:
	return Color.WHITE.lerp(night_tint(), 0.75)


func _draw_hero(h: Dictionary, live: bool) -> void:
	var id := str(h.id)
	var col: Color = h.color
	match id:
		"car":
			_draw_car(col, live, "stripe")
		"race":
			_draw_car(col, live, "race")
		"taxi":
			_draw_car(col, live, "taxi")
		"police":
			_draw_car(col, live, "police")
		"bus":
			_draw_bus(col, live)
		"tractor":
			_draw_tractor(col, live)
		"fire":
			_draw_fire(col, live)
		"bike", "girl_bike", "boy_bmx", "girl_trike", "boy_mtb":
			_draw_bike(col, live)
		"truck":
			_draw_truck(col, live)
		"kid":
			_draw_kid(col, live)
		"dog":
			_draw_dog(col, live)
		"cat":
			_draw_cat(col, live)
		"bunny":
			_draw_bunny(col, live)
		"duck":
			_draw_duck(col, live)
		"dino":
			_draw_dino(col, live)
		"bear":
			_draw_bear(col, live)
		"frog":
			_draw_frog(col, live)
		"fox":
			_draw_fox(col, live)
		"panda":
			_draw_panda(live)
		"penguin":
			_draw_penguin(live)
		_:
			_draw_car(col, live, "stripe")


func _headlights(y: float, gap: float, r: float) -> void:
	_c(Vector2(-gap, y), r, Color("#fff6c2"))
	_c(Vector2(gap, y), r, Color("#fff6c2"))
	if not ink:
		draw_circle(Vector2(-gap - r * 0.3, y - r * 0.3), r * 0.35, Color.WHITE)
		draw_circle(Vector2(gap - r * 0.3, y - r * 0.3), r * 0.35, Color.WHITE)


func _draw_car(col: Color, live: bool, kind: String) -> void:
	var body := _paint(col, live)
	var roof := body.lightened(0.14)
	if kind == "police":
		roof = Color("#ffffff")
	for wp in [Vector2(-36, -30), Vector2(36, -30), Vector2(-36, 30), Vector2(36, 30)]:
		_tire(wp, 16.0, 28.0)
	if kind == "race":
		_rrect(Rect2(-46, 44, 92, 14), 6.0, body.darkened(0.25))
	_rrect(Rect2(-34, -62, 68, 120), 30.0, body)
	if kind == "police":
		_rect(Rect2(-34, -4, 68, 22), Color("#2f6fed"))
	_rrect(Rect2(-26, -32, 52, 22), 9.0, GLASS)
	_rrect(Rect2(-27, -10, 54, 40), 13.0, roof)
	_rrect(Rect2(-23, 33, 46, 11), 5.0, GLASS)
	_headlights(-55.0, 18.0, 6.0)
	_rrect(Rect2(-28, 50, 13, 6), 3.0, Color("#ff4d6a"))
	_rrect(Rect2(15, 50, 13, 6), 3.0, Color("#ff4d6a"))
	if not ink:
		draw_line(Vector2(-18, -28), Vector2(-8, -14), Color(1, 1, 1, 0.75), 3.0)
		draw_colored_polygon(_rrect_pts(Rect2(-28, -56, 8, 40), 4.0), Color(1, 1, 1, 0.22))
	match kind:
		"stripe":
			_rect(Rect2(-6, -60, 12, 28), Color.WHITE)
			_rect(Rect2(-6, 44, 12, 12), Color.WHITE)
		"race":
			_rect(Rect2(-17, -60, 8, 28), Color.WHITE)
			_rect(Rect2(9, -60, 8, 28), Color.WHITE)
			_c(Vector2(0, -46), 9.0, Color.WHITE)
			if not ink:
				draw_string(ui_font, Vector2(-5, -40), "1", HORIZONTAL_ALIGNMENT_LEFT, -1, 16, EYE)
		"taxi":
			_rrect(Rect2(-14, -16, 28, 12), 3.0, Color("#3b3548"))
			if not ink:
				for i in 4:
					var cc := Color.WHITE if i % 2 == 0 else Color("#ffd23f")
					draw_rect(Rect2(-12 + float(i) * 6.0, -14, 6, 8), cc)
		"police":
			_rrect(Rect2(-22, -16, 44, 12), 4.0, Color("#3b3548"))
			var blink := sin(anim * 2.0) > 0.0
			_c(Vector2(-11, -10), 6.5, Color("#ff3b3b") if blink else Color("#8a2a2a"))
			_c(Vector2(11, -10), 6.5, Color("#3d8bff") if not blink else Color("#20407a"))
			if not ink:
				var glow := Color(1, 0.3, 0.3, 0.35) if blink else Color(0.3, 0.5, 1, 0.35)
				draw_circle(Vector2(-11 if blink else 11, -10), 16.0, glow)
	var fy := 12.0 if kind == "taxi" or kind == "police" else 8.0
	_eyes(fy, 11.0, 7.5)
	_smile(Vector2(0, fy + 7.0), 6.5, 2.6)
	_blush(fy + 9.0, 19.0, 4.0)


func _draw_bus(col: Color, live: bool) -> void:
	var body := _paint(col, live)
	for wp in [Vector2(-40, -54), Vector2(40, -54), Vector2(-40, 56), Vector2(40, 56)]:
		_tire(wp, 17.0, 30.0)
	_rrect(Rect2(-38, -92, 76, 180), 26.0, body)
	_rrect(Rect2(-30, -86, 60, 22), 9.0, GLASS)
	_rrect(Rect2(-30, -58, 60, 136), 15.0, body.lightened(0.14))
	for i in 5:
		_rrect(Rect2(-36, -52 + float(i) * 25.0, 6, 18), 3.0, GLASS)
		_rrect(Rect2(30, -52 + float(i) * 25.0, 6, 18), 3.0, GLASS)
	_rrect(Rect2(-13, -42, 26, 20), 6.0, body.darkened(0.12))
	_rect(Rect2(-30, 2, 60, 9), Color.WHITE)
	_headlights(-88.0, 22.0, 6.0)
	if not ink:
		draw_line(Vector2(-22, -82), Vector2(-12, -70), Color(1, 1, 1, 0.75), 3.0)
	_eyes(42.0, 13.0, 8.5)
	_smile(Vector2(0, 50), 7.5, 2.8)
	_blush(52.0, 22.0, 4.5)


func _draw_tractor(col: Color, live: bool) -> void:
	var body := _paint(col, live)
	_tire(Vector2(-42, 28), 26.0, 54.0)
	_tire(Vector2(42, 28), 26.0, 54.0)
	_tire(Vector2(-28, -52), 14.0, 24.0)
	_tire(Vector2(28, -52), 14.0, 24.0)
	_rrect(Rect2(-19, -72, 38, 56), 12.0, body)
	_rrect(Rect2(-31, -24, 62, 74), 18.0, body)
	_rrect(Rect2(-27, -18, 54, 44), 13.0, Color("#ffe066"))
	_c(Vector2(12, -54), 5.5, Color("#3b3548"))
	if not ink:
		for i in 3:
			draw_line(Vector2(-12, -68 + float(i) * 7.0), Vector2(12, -68 + float(i) * 7.0), Color(0, 0, 0, 0.18), 2.0)
		var t := fmod(clock * 1.6, 1.0)
		for k in 2:
			var tt := fmod(t + float(k) * 0.5, 1.0)
			draw_circle(Vector2(12 + tt * 8.0, -60 - tt * 40.0), 4.0 + tt * 7.0, Color(0.9, 0.9, 0.95, 0.55 * (1.0 - tt)))
	_eyes(0.0, 11.0, 7.5)
	_smile(Vector2(0, 8), 6.5, 2.6)
	_blush(10.0, 19.0, 4.0)


func _draw_fire(col: Color, live: bool) -> void:
	var body := _paint(col, live)
	for wp in [Vector2(-38, -50), Vector2(38, -50), Vector2(-38, 48), Vector2(38, 48)]:
		_tire(wp, 16.0, 28.0)
	_rrect(Rect2(-34, -82, 68, 158), 24.0, body)
	_rrect(Rect2(-27, -76, 54, 20), 8.0, GLASS)
	_rrect(Rect2(-28, -54, 56, 40), 12.0, body.lightened(0.14))
	var blink := sin(anim * 2.0) > 0.0
	_c(Vector2(-13, -50), 5.5, Color("#ffef6b") if blink else Color("#c98416"))
	_c(Vector2(13, -50), 5.5, Color("#ffef6b") if not blink else Color("#c98416"))
	_rect(Rect2(-34, -12, 68, 8), Color("#ffe14a"))
	_line(Vector2(-11, 0), Vector2(-11, 70), Color("#eeeaf6"), 5.0)
	_line(Vector2(11, 0), Vector2(11, 70), Color("#eeeaf6"), 5.0)
	for i in 6:
		_line(Vector2(-11, 6 + float(i) * 12.0), Vector2(11, 6 + float(i) * 12.0), Color("#eeeaf6"), 3.0)
	_headlights(-78.0, 20.0, 5.5)
	if not ink:
		draw_line(Vector2(-20, -72), Vector2(-10, -60), Color(1, 1, 1, 0.75), 3.0)
		if blink:
			draw_circle(Vector2(-13, -50), 14.0, Color(1, 0.9, 0.3, 0.35))
	_eyes(-34.0, 11.0, 7.0)
	_smile(Vector2(0, -27), 6.0, 2.5)
	_blush(-25.0, 19.0, 4.0)


func _draw_bike(col: Color, live: bool) -> void:
	var frame := _paint(col, live)
	_tire(Vector2(0, -60), 12.0, 34.0)
	_tire(Vector2(0, 48), 12.0, 36.0)
	_line(Vector2(0, -50), Vector2(0, 38), frame, 8.0)
	_line(Vector2(-22, -48), Vector2(22, -48), Color("#4b4560"), 6.0)
	_c(Vector2(-23, -48), 5.0, Color("#3b3548"))
	_c(Vector2(23, -48), 5.0, Color("#3b3548"))
	_cap(Vector2(-14, -2), Vector2(-21, -44), 5.5, SKIN)
	_cap(Vector2(14, -2), Vector2(21, -44), 5.5, SKIN)
	_c(Vector2(0, 10), 19.0, Color("#ffb4c8"))
	_c(Vector2(0, -16), 18.0, SKIN)
	_arc(Vector2(0, -16), 17.0, PI + 0.15, TAU - 0.15, frame, 9.0)
	_c(Vector2(0, -35), 5.0, frame)
	_eyes(-14.0, 7.0, 4.6)
	_smile(Vector2(0, -8), 4.5, 2.2)
	_blush(-7.0, 12.0, 3.0)


func _draw_truck(col: Color, live: bool) -> void:
	var cab := _paint(col, live)
	for wp in [Vector2(-42, -40), Vector2(42, -40), Vector2(-42, 22), Vector2(42, 22), Vector2(-42, 54), Vector2(42, 54)]:
		_tire(wp, 15.0, 26.0)
	_rrect(Rect2(-40, -12, 80, 86), 10.0, Color("#f3f5fa"))
	_rect(Rect2(-40, -12, 80, 10), Color("#ff6b6b"))
	_poly(_star_pts(18.0, 0.5, Vector2(0, 34)), Color("#ffd23f"))
	_rrect(Rect2(-34, -74, 68, 64), 18.0, cab)
	_rrect(Rect2(-26, -68, 52, 18), 7.0, GLASS)
	_rrect(Rect2(-28, -48, 56, 34), 11.0, cab.lightened(0.14))
	_headlights(-70.0, 20.0, 5.5)
	if not ink:
		draw_line(Vector2(-18, -64), Vector2(-9, -54), Color(1, 1, 1, 0.75), 3.0)
		for i in 3:
			draw_line(Vector2(-30 + float(i) * 30.0, 4), Vector2(-30 + float(i) * 30.0, 70), Color(0, 0, 0, 0.07), 3.0)
	_eyes(-35.0, 11.0, 7.0)
	_smile(Vector2(0, -28), 6.0, 2.5)
	_blush(-26.0, 19.0, 4.0)


func _draw_kid(col: Color, live: bool) -> void:
	var shirt := _paint(col, live)
	_paw(-12, 38, 0.0, 9.0, Color("#3d8bff"))
	_paw(12, 38, PI, 9.0, Color("#3d8bff"))
	_cap(Vector2(-20, -6), Vector2(-30, 12), 6.5, SKIN)
	_cap(Vector2(20, -6), Vector2(30, 12), 6.5, SKIN)
	_cap(Vector2(0, -6), Vector2(0, 22), 17.0, shirt)
	_c(Vector2(0, 4), 6.0, Color(1, 1, 1, 0.5))
	_c(Vector2(0, -34), 19.0, SKIN)
	_c(Vector2(0, -48), 14.0, Color("#7a4520"))
	_c(Vector2(-13, -42), 8.0, Color("#7a4520"))
	_c(Vector2(13, -42), 8.0, Color("#7a4520"))
	_c(Vector2(-19, -32), 4.5, SKIN)
	_c(Vector2(19, -32), 4.5, SKIN)
	_eyes(-32.0, 7.0, 4.8)
	_smile(Vector2(0, -26), 5.0, 2.4)
	_blush(-25.0, 12.0, 3.5)


func _draw_dog(col: Color, live: bool) -> void:
	var fur := _paint(col, live)
	var dk := fur.darkened(0.22)
	var wag := sin(anim * 2.0) * 14.0
	_cap(Vector2(0, 26), Vector2(24 + wag * 0.4, 8 - absf(wag) * 0.3), 5.5, fur)
	_paw(-15, 34, 0.0, 8.0, dk)
	_paw(15, 34, PI, 8.0, dk)
	_cap(Vector2(0, 16), Vector2(0, -2), 20.0, fur)
	_ell(Vector2(0, 14), 12.0, 13.0, fur.lightened(0.38))
	_c(Vector2(-10, 30), 6.0, fur.lightened(0.38))
	_c(Vector2(10, 30), 6.0, fur.lightened(0.38))
	_c(Vector2(0, -30), 20.0, fur)
	_ell(Vector2(-19, -28), 7.5, 14.0, dk)
	_ell(Vector2(19, -28), 7.5, 14.0, dk)
	_ell(Vector2(0, -21), 11.0, 8.5, fur.lightened(0.4))
	_ell(Vector2(0, -25), 4.5, 3.5, EYE)
	_eyes(-35.0, 8.0, 4.6)
	_c(Vector2(0, -14), 3.5, Color("#ff7f9e"))
	_blush(-22.0, 13.0, 3.5)


func _draw_cat(col: Color, live: bool) -> void:
	var fur := _paint(col, live)
	var wag := sin(anim * 2.0) * 10.0
	_cap(Vector2(10, 24), Vector2(30 + wag, -4), 5.5, fur.darkened(0.08))
	_paw(-13, 32, 0.0, 7.0, fur.darkened(0.15))
	_paw(13, 32, PI, 7.0, fur.darkened(0.15))
	_cap(Vector2(0, 14), Vector2(0, -2), 17.0, fur)
	_ell(Vector2(0, 14), 9.0, 11.0, Color("#fff1e0"))
	_poly(PackedVector2Array([Vector2(-19, -36), Vector2(-5, -44), Vector2(-15, -60)]), fur)
	_poly(PackedVector2Array([Vector2(19, -36), Vector2(5, -44), Vector2(15, -60)]), fur)
	_c(Vector2(0, -30), 18.0, fur)
	if not ink:
		draw_colored_polygon(PackedVector2Array([Vector2(-15, -42), Vector2(-9, -45), Vector2(-14, -54)]), Color("#ffb6c8"))
		draw_colored_polygon(PackedVector2Array([Vector2(15, -42), Vector2(9, -45), Vector2(14, -54)]), Color("#ffb6c8"))
		for i in 3:
			draw_line(Vector2(-27, -36 + float(i) * 4.0), Vector2(-17, -34 + float(i) * 2.0), Color(EYE, 0.6), 1.5)
	_eyes(-32.0, 7.5, 4.8)
	_ell(Vector2(0, -24), 3.0, 2.2, Color("#ff7f9e"))
	_smile(Vector2(-3, -22), 3.0, 1.8)
	_smile(Vector2(3, -22), 3.0, 1.8)
	_blush(-24.0, 12.0, 3.5)


func _draw_bunny(col: Color, live: bool) -> void:
	var fur := _paint(col, live)
	_paw(-12, 34, 0.0, 8.0, Color("#ffd3de"))
	_paw(12, 34, PI, 8.0, Color("#ffd3de"))
	_cap(Vector2(0, 14), Vector2(0, -2), 18.0, fur)
	_ell(Vector2(0, 14), 10.0, 12.0, Color("#ffe7ee"))
	var flop := sin(anim * 2.0) * 0.08
	_cap(Vector2(-8, -42), Vector2(-14 - flop * 40.0, -78), 7.5, fur)
	_cap(Vector2(8, -42), Vector2(14 + flop * 40.0, -78), 7.5, fur)
	_cap(Vector2(-9, -46), Vector2(-14 - flop * 40.0, -74), 3.5, Color("#ffb6c8"))
	_cap(Vector2(9, -46), Vector2(14 + flop * 40.0, -74), 3.5, Color("#ffb6c8"))
	_c(Vector2(0, -28), 18.0, fur)
	_eyes(-30.0, 7.0, 4.8)
	_ell(Vector2(0, -22), 3.0, 2.2, Color("#ff7f9e"))
	_rect(Rect2(-3, -19, 6, 5), Color.WHITE)
	_blush(-22.0, 12.0, 3.5)


func _draw_duck(col: Color, live: bool) -> void:
	var body := _paint(col, live)
	var step := sin(anim * 2.0) * 7.0
	_ell(Vector2(-12 + step, 36), 9.0, 5.0, Color("#ff9f1c"))
	_ell(Vector2(12 - step, 36), 9.0, 5.0, Color("#ff9f1c"))
	_c(Vector2(0, 10), 24.0, body)
	_ell(Vector2(-22, 6), 8.0, 14.0, body.darkened(0.08))
	_ell(Vector2(22, 6), 8.0, 14.0, body.darkened(0.08))
	_c(Vector2(0, -26), 18.0, body)
	_ell(Vector2(0, -18), 11.0, 5.5, Color("#ff9f1c"))
	_eyes(-30.0, 7.5, 4.8)
	_blush(-22.0, 14.0, 3.5)
	if not ink:
		draw_line(Vector2(-7, -18), Vector2(7, -18), Color(0.7, 0.35, 0.0, 0.5), 1.5)


func _draw_dino(col: Color, live: bool) -> void:
	var body := _paint(col, live)
	var dk := body.darkened(0.18)
	_poly(PackedVector2Array([Vector2(10, 22), Vector2(14, 6), Vector2(40, 30)]), body)
	_paw(-16, 36, 0.0, 9.0, dk)
	_paw(16, 36, PI, 9.0, dk)
	for i in 5:
		var a := -PI * 0.5 + (float(i) - 2.0) * 0.42
		var base := Vector2(0, -32) + Vector2(cos(a), sin(a)) * 18.0
		var tip := Vector2(0, -32) + Vector2(cos(a), sin(a)) * 30.0
		var side := Vector2(cos(a), sin(a)).orthogonal() * 6.0
		_poly(PackedVector2Array([base + side, tip, base - side]), Color("#ffb03a"))
	_cap(Vector2(0, 14), Vector2(0, -6), 22.0, body)
	_ell(Vector2(0, 14), 13.0, 15.0, body.lightened(0.35))
	_cap(Vector2(-18, -2), Vector2(-24, 8), 5.0, body)
	_cap(Vector2(18, -2), Vector2(24, 8), 5.0, body)
	_c(Vector2(0, -32), 20.0, body)
	_eyes(-36.0, 8.0, 5.0)
	_smile(Vector2(0, -26), 7.0, 2.4)
	_blush(-24.0, 14.0, 3.5)
	if not ink:
		draw_circle(Vector2(-4, -22), 1.5, Color(EYE, 0.6))
		draw_circle(Vector2(4, -22), 1.5, Color(EYE, 0.6))


func _draw_bear(col: Color, live: bool) -> void:
	var fur := _paint(col, live)
	var dk := fur.darkened(0.2)
	_paw(-17, 36, 0.0, 9.0, dk)
	_paw(17, 36, PI, 9.0, dk)
	_c(Vector2(0, 12), 26.0, fur)
	_ell(Vector2(0, 14), 14.0, 15.0, Color("#f3d2b5"))
	_c(Vector2(-16, -46), 9.0, fur)
	_c(Vector2(16, -46), 9.0, fur)
	_c(Vector2(-16, -46), 4.5, Color("#f3c9b0"))
	_c(Vector2(16, -46), 4.5, Color("#f3c9b0"))
	_c(Vector2(0, -28), 21.0, fur)
	_ell(Vector2(0, -20), 10.0, 8.0, Color("#f3d2b5"))
	_ell(Vector2(0, -24), 4.5, 3.5, EYE)
	_eyes(-33.0, 8.5, 4.8)
	_smile(Vector2(0, -19), 3.5, 2.0)
	_blush(-20.0, 14.0, 3.5)


func _draw_frog(col: Color, live: bool) -> void:
	var body := _paint(col, live)
	var kick := absf(sin(anim * 2.0)) * 9.0
	_ell(Vector2(-26 - kick, 26), 12.0, 7.0, body.darkened(0.12))
	_ell(Vector2(26 + kick, 26), 12.0, 7.0, body.darkened(0.12))
	_ell(Vector2(0, 4), 30.0, 26.0, body)
	_ell(Vector2(0, 12), 17.0, 13.0, body.lightened(0.35))
	_c(Vector2(-16, -24), 12.0, body)
	_c(Vector2(16, -24), 12.0, body)
	_eyes(-26.0, 16.0, 8.0)
	_arc(Vector2(0, -12), 13.0, 0.25, PI - 0.25, Color(EYE, 0.86), 2.6)
	_blush(-6.0, 22.0, 4.5)


func _draw_fox(col: Color, live: bool) -> void:
	var fur := _paint(col, live)
	var wag := sin(anim * 2.0) * 10.0
	_ell(Vector2(26 + wag * 0.5, 14), 11.0, 20.0, fur)
	_c(Vector2(28 + wag * 0.5, -2), 7.0, Color.WHITE)
	_paw(-13, 34, 0.0, 7.0, Color("#4a3540"))
	_paw(13, 34, PI, 7.0, Color("#4a3540"))
	_cap(Vector2(0, 14), Vector2(0, -2), 17.0, fur)
	_ell(Vector2(0, 14), 9.0, 12.0, Color.WHITE)
	_poly(PackedVector2Array([Vector2(-20, -34), Vector2(-4, -44), Vector2(-17, -62)]), fur)
	_poly(PackedVector2Array([Vector2(20, -34), Vector2(4, -44), Vector2(17, -62)]), fur)
	_c(Vector2(0, -30), 19.0, fur)
	_ell(Vector2(-9, -20), 10.0, 7.0, Color.WHITE)
	_ell(Vector2(9, -20), 10.0, 7.0, Color.WHITE)
	if not ink:
		draw_colored_polygon(PackedVector2Array([Vector2(-16, -42), Vector2(-9, -45), Vector2(-15, -55)]), Color("#4a3540"))
		draw_colored_polygon(PackedVector2Array([Vector2(16, -42), Vector2(9, -45), Vector2(15, -55)]), Color("#4a3540"))
	_ell(Vector2(0, -22), 3.5, 2.6, EYE)
	_eyes(-33.0, 8.0, 4.8)
	_blush(-22.0, 15.0, 3.5)


func _draw_panda(live: bool) -> void:
	var fur := _paint(Color("#fbfbfb"), live)
	var dark := _paint(Color("#3a3446"), live)
	_paw(-16, 36, 0.0, 9.0, dark)
	_paw(16, 36, PI, 9.0, dark)
	_c(Vector2(0, 12), 25.0, fur)
	_ell(Vector2(-20, 6), 8.0, 13.0, dark)
	_ell(Vector2(20, 6), 8.0, 13.0, dark)
	_c(Vector2(-16, -46), 8.5, dark)
	_c(Vector2(16, -46), 8.5, dark)
	_c(Vector2(0, -28), 21.0, fur)
	_ell(Vector2(-8, -31), 7.0, 8.5, dark)
	_ell(Vector2(8, -31), 7.0, 8.5, dark)
	_eyes(-31.0, 8.0, 4.0)
	_ell(Vector2(0, -21), 4.0, 3.0, dark)
	_smile(Vector2(0, -17), 3.0, 1.8)
	_blush(-20.0, 15.0, 3.5)


func _draw_penguin(live: bool) -> void:
	var dark := _paint(Color("#34304a"), live)
	var step := sin(anim * 2.0) * 6.0
	_ell(Vector2(-12, 38 + step * 0.3), 9.0, 5.0, Color("#ff9f1c"))
	_ell(Vector2(12, 38 - step * 0.3), 9.0, 5.0, Color("#ff9f1c"))
	_ell(Vector2(-24, 6), 7.0, 17.0, dark)
	_ell(Vector2(24, 6), 7.0, 17.0, dark)
	_ell(Vector2(0, 0), 25.0, 38.0, dark)
	_ell(Vector2(0, 10), 17.0, 25.0, Color.WHITE)
	_ell(Vector2(-7, -22), 9.0, 10.0, Color.WHITE)
	_ell(Vector2(7, -22), 9.0, 10.0, Color.WHITE)
	_eyes(-22.0, 7.0, 4.2)
	_poly(PackedVector2Array([Vector2(-6, -14), Vector2(6, -14), Vector2(0, -6)]), Color("#ff9f1c"))
	_blush(-12.0, 13.0, 3.5)


# ---------------------------------------------------------------------------
# Effects
# ---------------------------------------------------------------------------

func _draw_weather() -> void:
	for w in weather:
		var p: Vector2 = w.p
		var r := float(w.r)
		match str(w.kind):
			"snow":
				draw_circle(p, r + 2.5, Color(0.75, 0.86, 1, 0.35))
				draw_circle(p, r, Color(1, 1, 1, 0.95))
			"leaves":
				var cols: Array[Color] = [Color("#e8822a"), Color("#d9541e"), Color("#f2a93b")]
				_leaf_shape(p, r * 1.7, float(w.rot), cols[int(r) % cols.size()])
			_:
				_leaf_shape(p, r * 1.3, float(w.rot), Color("#ffc1d9"))


func _leaf_shape(c: Vector2, r: float, rot: float, col: Color) -> void:
	var ax := Vector2(cos(rot), sin(rot))
	var ay := Vector2(-ax.y, ax.x)
	var pts := PackedVector2Array()
	for i in 12:
		var a := TAU * float(i) / 12.0
		pts.append(c + ax * cos(a) * r + ay * sin(a) * r * 0.5)
	draw_colored_polygon(pts, col.darkened(0.25))
	var inner := PackedVector2Array()
	for p in pts:
		inner.append(c + (p - c) * 0.72)
	draw_colored_polygon(inner, col)


func _draw_fx() -> void:
	for p in pops:
		var a := clampf(float(p.life) / float(p.maxl), 0.0, 1.0)
		var col: Color = p.col
		var spot: Vector2 = p.p
		if p.has("conf"):
			col.a = clampf(a * 3.0, 0.0, 1.0)
			var ang := float(p.life) * 7.0 + spot.x * 0.05
			var ax := Vector2(cos(ang), sin(ang)) * float(p.rad)
			var ay := Vector2(-ax.y, ax.x) * 0.5
			draw_colored_polygon(PackedVector2Array([spot + ax + ay, spot - ax + ay, spot - ax - ay, spot + ax - ay]), col)
			continue
		col.a = a
		var glow := col
		glow.a = a * 0.3
		draw_circle(spot, float(p.rad) * 1.8, glow)
		_sparkle(spot, float(p.rad) * 1.5, col)
	if ui_font == null:
		return
	for f in floaters:
		var a2 := clampf(float(f.life) / 0.75, 0.0, 1.0)
		_txt(f.p as Vector2, str(f.get("txt", "+1")), 46, Color(1, 0.88, 0.25, a2), 10, true)


func _draw_bubble(anchor: Vector2, text: String, fade: float) -> void:
	if ui_font == null:
		return
	var size := 34
	var w := ui_font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x + 44.0
	var rect := Rect2(anchor.x - w * 0.5, anchor.y - 62.0, w, 56.0)
	var ink_c := Color(INK, fade)
	var white := Color(1, 1, 1, fade)
	var tail := PackedVector2Array([anchor + Vector2(-13, -10), anchor + Vector2(13, -10), anchor + Vector2(0, 12)])
	var tail_ink := PackedVector2Array([anchor + Vector2(-19, -10), anchor + Vector2(19, -10), anchor + Vector2(0, 18)])
	draw_colored_polygon(_rrect_pts(rect.grow(4.0), 32.0), ink_c)
	draw_colored_polygon(tail_ink, ink_c)
	draw_colored_polygon(_rrect_pts(rect, 28.0), white)
	draw_colored_polygon(tail, white)
	_txt(Vector2(anchor.x, rect.position.y + 41.0), text, size, Color(INK, fade), 0, true)


func _draw_cheer(view: Vector2) -> void:
	if cheer_t <= 0.0 or ui_font == null:
		return
	var age := CHEER_TIME - cheer_t
	var grow := minf(1.0, age / 0.25)
	var fade := clampf(cheer_t / 0.4, 0.0, 1.0)
	var c := Vector2(view.x * 0.5, view.y * 0.34)
	for i in 14:
		var a := age * 0.8 + float(i) * TAU / 14.0
		var d0 := Vector2(cos(a), sin(a))
		var d1 := Vector2(cos(a + 0.12), sin(a + 0.12))
		draw_colored_polygon(PackedVector2Array([c, c + d0 * 420.0 * grow, c + d1 * 420.0 * grow]), Color(1, 1, 0.85, 0.13 * fade))
	var size := int(92.0 * (0.55 + 0.45 * grow) + 5.0 * sin(age * 8.0))
	var w := ui_font.get_string_size(cheer_text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	var star_r := 34.0 * grow * fade
	if star_r > 4.0:
		var line := 4.0 * fade
		_sticker(_d_star.bind(star_r, true), c + Vector2(-w * 0.5 - 56.0, -30.0), sin(age * 4.0) * 0.3, Vector2.ONE, line)
		_sticker(_d_star.bind(star_r, true), c + Vector2(w * 0.5 + 56.0, -30.0), -sin(age * 4.0) * 0.3, Vector2.ONE, line)
	_txt(c, cheer_text, size, Color(1, 0.88, 0.24, fade), 16, true)
	_txt(c + Vector2(0, 58), cheer_sub, 38, Color(1, 1, 1, fade), 10, true)


# ---------------------------------------------------------------------------
# HUD and menu
# ---------------------------------------------------------------------------

func _draw_hud(view: Vector2) -> void:
	var pulse := 0.75 + 0.25 * sin(clock * 3.6)
	var ay := view.y * 0.62
	var hy := _horizon()
	var left_edge := _proj(_road_bounds().x - VERGE, _depth_at(ay)).x
	var left_x := minf(view.x * 0.08, left_edge - 70.0)
	var right_x := view.x - left_x
	_draw_arrow(Vector2(left_x, ay), -1.0, pulse)
	_draw_arrow(Vector2(right_x, ay), 1.0, pulse)
	if hy > 0.0:
		_draw_star_badge(Vector2(24, 20), str(score))
	_draw_speedo(Vector2(view.x - 92.0, 74.0))
	for dir in [1, -1]:
		_draw_pedal(_pedal_pos(dir), dir, gas == dir)


## Speed dial: green - yellow - red arc, a needle and a happy face that gets excited.
func _draw_speedo(c: Vector2) -> void:
	var r := 58.0
	var a0 := PI * 0.85
	var a1 := PI * 2.15
	draw_circle(c + Vector2(0, 6), r + 6.0, Color(INK, 0.22))
	draw_circle(c, r + 5.0, INK)
	draw_circle(c, r, Color("#fff8ec"))
	var n := 18
	for i in n:
		var u := float(i) / float(n)
		var col := Color("#5fd35f").lerp(Color("#ffd23f"), clampf(u * 2.0, 0.0, 1.0)).lerp(Color("#ff4d5a"), clampf(u * 2.0 - 1.0, 0.0, 1.0))
		draw_arc(c, r - 12.0, lerpf(a0, a1, u), lerpf(a0, a1, u + 1.0 / float(n)) + 0.01, 4, col, 12.0)
	var k := _speed01()
	var a := lerpf(a0, a1, k) + sin(clock * 40.0) * 0.02 * k
	var tip := c + Vector2(cos(a), sin(a)) * (r - 10.0)
	draw_line(c, tip, INK, 7.0)
	draw_circle(tip, 3.5, INK)
	draw_line(c, tip, Color("#ff4d5a"), 3.5)
	draw_circle(c, 9.0, INK)
	draw_circle(c, 6.0, Color("#ff4d5a"))
	# Little face below the hub.
	var f := c + Vector2(0, 28)
	draw_circle(f + Vector2(-9, -3), 3.0, EYE)
	draw_circle(f + Vector2(9, -3), 3.0, EYE)
	draw_arc(f + Vector2(0, -1), 6.0 + 3.0 * k, 0.3, PI - 0.3, 10, EYE, 2.5)
	if k > 0.85:
		_sparkle(c + Vector2(r * 0.8, -r * 0.8), 8.0 + 3.0 * sin(clock * 12.0), Color(1, 0.95, 0.5))


func _draw_pedal(c: Vector2, dir: int, on: bool) -> void:
	var r := 38.0
	var fill := Color("#5fd35f") if dir > 0 else Color("#ff8a3d")
	var press := Vector2(0, 4.0) if on else Vector2.ZERO
	draw_circle(c + Vector2(0, 6), r + 5.0, Color(INK, 0.22))
	draw_circle(c + press, r + 5.0, INK)
	draw_circle(c + press, r, fill.lightened(0.25) if on else fill)
	draw_circle(c + press + Vector2(-r * 0.3, -r * 0.35), r * 0.22, Color(1, 1, 1, 0.45))
	var q := c + press
	var d := -float(dir)
	var count := 2 if dir > 0 else 1
	for j in count:
		var o := q + Vector2(0, 0.0 if count == 1 else -8.0 + 16.0 * float(j))
		var tri := PackedVector2Array([o + Vector2(0, d * 12.0), o + Vector2(-14, -d * 6.0), o + Vector2(14, -d * 6.0)])
		draw_colored_polygon(tri, Color.WHITE)
		draw_polyline(PackedVector2Array([tri[0], tri[1], tri[2], tri[0]]), INK, 2.5)


## Inverse of _proj_y: the distance ahead whose ground is at screen height y.
func _depth_at(y: float) -> float:
	var h := vs.y * HORIZON
	var s := maxf(0.05, (y - h) / (vs.y * CAR_Y - h))
	return DEPTH * (1.0 / s - 1.0)


func _draw_star_badge(at: Vector2, text: String) -> void:
	if ui_font == null:
		return
	var size := int(56 + score_pop * 14.0)
	var text_w := ui_font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	var badge := Rect2(at.x, at.y, maxf(150.0, text_w + 110.0), 80)
	_panel(badge, 40.0, Color("#fffaf0"), 4.0)
	_sticker(_d_star.bind(26.0, true), Vector2(badge.position.x + 46, badge.position.y + 42), sin(clock * 2.0) * 0.12, Vector2.ONE, 3.0)
	_txt(Vector2(badge.position.x + 82, badge.position.y + 60), text, size, Color("#ffb21f"), 8, false)


func _panel(r: Rect2, rad: float, fill: Color, line: float) -> void:
	draw_colored_polygon(_rrect_pts(Rect2(r.position + Vector2(0, 6), r.size).grow(line), rad + line), Color(INK, 0.22))
	draw_colored_polygon(_rrect_pts(r.grow(line), rad + line), INK)
	draw_colored_polygon(_rrect_pts(r, rad), fill)
	var top := Rect2(r.position + Vector2(rad * 0.5, 5), Vector2(r.size.x - rad, minf(10.0, r.size.y * 0.18)))
	if top.size.x > 4.0:
		draw_colored_polygon(_rrect_pts(top, top.size.y * 0.5), Color(1, 1, 1, 0.45))


func _disc(c: Vector2, r: float, fill: Color, line: float) -> void:
	draw_circle(c + Vector2(0, 6), r + line, Color(INK, 0.22))
	draw_circle(c, r + line, INK)
	draw_circle(c, r, fill)
	draw_circle(c + Vector2(-r * 0.3, -r * 0.35), r * 0.22, Color(1, 1, 1, 0.45))


func _draw_arrow(center: Vector2, dir: float, pulse: float) -> void:
	draw_circle(center, 62.0 + 6.0 * pulse, Color(1, 0.35, 0.4, 0.14 * pulse))
	_disc(center, 46.0, Color.WHITE, 5.0)
	var n := Vector2(dir, 0)
	var side := Vector2(0, 1)
	var tip := center + n * 26.0
	var back := center - n * 14.0
	var tri := PackedVector2Array([tip, back + side * 24.0, back - side * 24.0])
	var tri_ink := PackedVector2Array([tip + n * 6.0, back + side * 30.0 - n * 4.0, back - side * 30.0 - n * 4.0])
	draw_colored_polygon(tri_ink, INK)
	draw_colored_polygon(tri, Color("#ff4d5a"))


func _draw_switch_hint(view: Vector2) -> void:
	var c := Vector2(78.0, view.y - 84.0)
	_disc(c, 42.0, Color("#fff8ec"), 4.0)
	if not _hero_icon(_hero(), c, 1.0):
		_sticker(_draw_hero.bind(_hero(), false), c + Vector2(0, 4), 0.0, Vector2(0.3, 0.3), 1.6)
	_chip(c + Vector2(50, 32), "Esc", 18, Color("#3d7fe8"))


func _chip(center: Vector2, label: String, size: int, fill: Color) -> void:
	if ui_font == null:
		return
	var w := maxf(ui_font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x + 28.0, 50.0)
	var h := float(size) + 18.0
	_panel(Rect2(center.x - w * 0.5, center.y - h * 0.5, w, h), h * 0.5, fill, 3.0)
	_txt(center + Vector2(0, float(size) * 0.36), label, size, Color.WHITE, 0, true)


func _txt(pos: Vector2, text: String, size: int, col: Color, line: int, center: bool) -> void:
	if ui_font == null:
		return
	var p := pos
	if center:
		p.x -= ui_font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x * 0.5
	if line > 0:
		var shade := Color(INK, 0.3 * col.a)
		draw_string_outline(ui_font, p + Vector2(0, maxf(3.0, size * 0.06)), text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, line, shade)
		draw_string_outline(ui_font, p, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, line, Color(INK, col.a))
	draw_string(ui_font, p, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, col)


func _music_btn() -> Vector2:
	return Vector2(_view().x - 64.0, 62.0)


func _fps_btn_rect() -> Rect2:
	var c := _music_btn() + Vector2(0, 66.0)
	return Rect2(c.x - 44.0, c.y - 17.0, 88.0, 34.0)


func _lanes_btn_rect() -> Rect2:
	var c := _music_btn() + Vector2(-10.0, 112.0)
	return Rect2(c.x - 54.0, c.y - 17.0, 108.0, 34.0)


func _draw_lanes_btn() -> void:
	var r := _lanes_btn_rect()
	_panel(r, 17.0, Color("#f08a24"), 3.0)
	_txt(r.get_center() + Vector2(0, 6.5), "%d %s" % [LANES, "смуги" if LANES < 5 else "смуг"], 18, Color.WHITE, 0, true)


func _draw_fps_btn() -> void:
	var r := _fps_btn_rect()
	_panel(r, 17.0, Color("#8e5cf0"), 3.0)
	_txt(r.get_center() + Vector2(0, 6.5), "%d FPS" % fps_cap, 18, Color.WHITE, 0, true)


func _draw_music_btn() -> void:
	var c := _music_btn()
	_disc(c, 36.0, Color("#fff8ec") if music_on else Color("#e9e4ef"), 4.0)
	var col := Color("#8e5cf0") if music_on else Color("#a39bb2")
	draw_circle(c + Vector2(-11, 12), 7.5, col)
	draw_circle(c + Vector2(11, 7), 7.5, col)
	draw_line(c + Vector2(-5, 12), c + Vector2(-5, -15), col, 4.0)
	draw_line(c + Vector2(17, 7), c + Vector2(17, -20), col, 4.0)
	draw_colored_polygon(PackedVector2Array([
		c + Vector2(-7, -13), c + Vector2(19, -22), c + Vector2(19, -15), c + Vector2(-7, -6),
	]), col)
	if not music_on:
		draw_line(c + Vector2(-24, -24), c + Vector2(24, 24), Color("#ff4d5a"), 6.0)


func _draw_menu(view: Vector2) -> void:
	if heroes.is_empty():
		return
	var h := _hero()
	var ride := not bool(h.run)
	base_off = Vector2.ZERO
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	_draw_world(false)
	var pulse := 0.5 + 0.5 * sin(clock * 4.0)
	var cx := view.x * 0.5
	var hero_y := view.y * 0.53
	var big := 1.45 if view.y < 700.0 else 1.6

	draw_colored_polygon(_ell_pts(Vector2(cx, hero_y + 70.0), 170.0, 40.0), Color(1, 1, 1, 0.28))
	draw_colored_polygon(_ell_pts(Vector2(cx, hero_y + 70.0), 130.0, 29.0), Color(1, 1, 1, 0.38))
	var prev := posmod(pick - 1, heroes.size())
	var nxt := posmod(pick + 1, heroes.size())
	_menu_hero(Vector2(view.x * 0.22, hero_y + 34.0), 0.72, heroes[prev], 0.0)
	_menu_hero(Vector2(view.x * 0.78, hero_y + 34.0), 0.72, heroes[nxt], 0.0)
	_menu_hero(Vector2(cx, hero_y), big, h, _hop())
	_draw_arrow(Vector2(view.x * 0.075, hero_y), -1.0, pulse)
	_draw_arrow(Vector2(view.x * 0.925, hero_y), 1.0, pulse)
	if say_t > 0.0:
		_draw_bubble(Vector2(cx + 150.0, hero_y - 84.0), str(h.say), clampf(say_t / 0.3, 0.0, 1.0))

	_txt(Vector2(cx, 66), "Ким граємо?", 46, Color.WHITE, 12, true)
	_chip(Vector2(cx, 112), "Їхати" if ride else "Бігати", 24, Color("#2f6fed") if ride else Color("#1f9d4a"))
	_txt(Vector2(cx, 196), str(h.name), 64, Color("#ffe14a"), 14, true)

	var play := Rect2(cx - 120.0, view.y - 220.0, 240.0, 84.0)
	var grow := 3.0 * pulse
	_panel(play.grow(grow), 42.0 + grow, Color("#36c25a"), 5.0)
	var tc := Vector2(play.position.x + 56.0, play.get_center().y)
	draw_colored_polygon(PackedVector2Array([
		tc + Vector2(-14, -24), tc + Vector2(26, 0), tc + Vector2(-14, 24),
	]), Color.WHITE)
	_txt(Vector2(play.position.x + 152.0, play.position.y + 56.0), "Грати!", 34, Color.WHITE, 0, true)

	_draw_roster(view)
	if total_stars > 0:
		_draw_star_badge(Vector2(24, 20), str(total_stars))
	_draw_music_btn()
	_draw_fps_btn()
	_draw_lanes_btn()


func _menu_hero(at: Vector2, sc: float, h: Dictionary, lift: float) -> void:
	if _has_sprites(h):
		var s := sc * (0.72 if bool(h.run) else 0.86)
		_hero_shadow(h, at, s, lift)
		var fr := _front_frame() if sc > 1.0 else 0
		_hero_sprite(h, "front", fr, at + Vector2(0, lift), s, 0.0, _hero_light())
		return
	var bob := absf(sin(anim * 2.0)) * -10.0 if bool(h.run) else 0.0
	_hero_shadow(h, at, sc, lift + bob)
	_sticker(_draw_hero.bind(h, false), at + Vector2(0, bob + lift), 0.0, Vector2(sc, sc), 4.0 if sc > 1.0 else 3.0)


func _draw_roster(view: Vector2) -> void:
	var strip_y := view.y - 58.0
	_panel(Rect2(-30, view.y - 116.0, view.x + 60, 160), 36.0, Color("#fff6e6"), 4.0)
	var boundary := (_icon_x(RIDE_COUNT - 1, view.x) + _icon_x(RIDE_COUNT, view.x)) * 0.5
	if boundary > -10.0 and boundary < view.x + 10.0:
		draw_line(Vector2(boundary, strip_y - 38), Vector2(boundary, strip_y + 38), Color(INK, 0.35), 4)
	for i in heroes.size():
		var x := _icon_x(i, view.x)
		if x < -70.0 or x > view.x + 70.0:
			continue
		var current := i == pick
		var plate := Color("#d7f1ff") if not bool(heroes[i].run) else Color("#e3f7d6")
		if current:
			var halo := 0.35 + 0.2 * sin(anim * 3.0)
			draw_circle(Vector2(x, strip_y), 50, Color(1, 0.86, 0.3, halo))
			_disc(Vector2(x, strip_y), 36, Color("#ffe14a"), 4.0)
		else:
			_disc(Vector2(x, strip_y), 30, plate, 3.0)
		var sc := 0.27 if current else 0.23
		if _hero_icon(heroes[i], Vector2(x, strip_y), sc / 0.27):
			continue
		_sticker(_draw_hero.bind(heroes[i], false), Vector2(x, strip_y + 5.0), 0.0, Vector2(sc, sc), 1.6)


func _icon_x(i: int, view_w: float) -> float:
	var step := 76.0
	var extra := 40.0 if i >= RIDE_COUNT else 0.0
	var cur_extra := 40.0 if pick >= RIDE_COUNT else 0.0
	return view_w * 0.5 + (float(i) - float(pick)) * step + extra - cur_extra


# ---------------------------------------------------------------------------
# Sound
# ---------------------------------------------------------------------------

func _make_sounds() -> void:
	collect_sfx = AudioStreamPlayer.new()
	collect_sfx.stream = _wav([523.25, 659.25, 783.99], 0.32, 0.22)
	collect_sfx.volume_db = -2.0
	add_child(collect_sfx)
	bump_sfx = AudioStreamPlayer.new()
	bump_sfx.stream = _wav([196.0, 146.83], 0.2, 0.16)
	bump_sfx.volume_db = -4.0
	add_child(bump_sfx)
	voice_sfx = AudioStreamPlayer.new()
	voice_sfx.volume_db = -1.0
	add_child(voice_sfx)
	cheer_sfx = AudioStreamPlayer.new()
	cheer_sfx.stream = _wav([523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5], 0.9, 0.24, 0.3)
	cheer_sfx.volume_db = -2.0
	add_child(cheer_sfx)
	rainbow_sfx = AudioStreamPlayer.new()
	rainbow_sfx.stream = _wav([784.0, 988.0, 1175.0, 1568.0, 1319.0, 1568.0], 0.5, 0.2, 0.2)
	rainbow_sfx.volume_db = -3.0
	add_child(rainbow_sfx)
	music = AudioStreamPlayer.new()
	music.stream = _make_music()
	music.volume_db = -13.0
	add_child(music)
	if music_on:
		music.play()


## A cheerful 8-bar loop: soft melody over a triangle bass.
func _make_music() -> AudioStreamWAV:
	var rate := 22050
	var mel: Array[int] = [
		72, 76, 79, 76, 77, 81, 79, -1,
		76, 79, 84, 79, 81, 79, 76, -1,
		74, 77, 81, 77, 79, 77, 76, 74,
		72, 76, 74, 71, 72, -1, 72, -1,
	]
	var bass: Array[int] = [48, 53, 48, 53, 50, 55, 55, 48]
	var mel_f: Array[float] = []
	for m in mel:
		mel_f.append(0.0 if m < 0 else 440.0 * pow(2.0, float(m - 69) / 12.0))
	var bass_f: Array[float] = []
	for b in bass:
		bass_f.append(440.0 * pow(2.0, float(b - 69) / 12.0))
	var step := 0.22
	var frames := int(float(rate) * step * float(mel.size()))
	var pcm := PackedByteArray()
	pcm.resize(frames * 2)
	for i in frames:
		var t := float(i) / float(rate)
		var n := mini(mel.size() - 1, int(t / step))
		var lt := t - float(n) * step
		var s := 0.0
		var f := mel_f[n]
		if f > 0.0:
			var env := minf(1.0, lt / 0.01) * exp(-lt * 7.0)
			s += (sin(TAU * f * t) + 0.25 * sin(TAU * 2.0 * f * t)) * env * 0.16
		var bi := mini(bass.size() - 1, int(t / (step * 4.0)))
		var bt := t - float(bi) * step * 4.0
		var benv := minf(1.0, bt / 0.02) * exp(-bt * 2.5)
		s += asin(sin(TAU * bass_f[bi] * t)) * 0.6366 * benv * 0.14
		pcm.encode_s16(i * 2, int(clampf(s, -1.0, 1.0) * 32767.0))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.stereo = false
	stream.data = pcm
	stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
	stream.loop_begin = 0
	stream.loop_end = frames
	return stream


func _wav(freqs: Array, duration: float, volume: float, harm: float = 0.0) -> AudioStreamWAV:
	var rate := 22050
	var frames := int(float(rate) * duration)
	var pcm := PackedByteArray()
	pcm.resize(frames * 2)
	var note_len := duration / float(freqs.size())
	for i in frames:
		var t := float(i) / float(rate)
		var note := mini(freqs.size() - 1, int(t / note_len))
		var local_t := t - float(note) * note_len
		var env := sin(PI * clampf(local_t / note_len, 0.0, 1.0))
		var f := float(freqs[note])
		var wave := (sin(TAU * f * t) + harm * sin(TAU * 2.0 * f * t)) / (1.0 + harm)
		var sample := wave * env * volume
		pcm.encode_s16(i * 2, int(clampf(sample, -1.0, 1.0) * 32767.0))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.stereo = false
	stream.data = pcm
	return stream


# ---------------------------------------------------------------------------
# Geometry helpers
# ---------------------------------------------------------------------------

func _view() -> Vector2:
	var s := get_viewport_rect().size
	if s.x < 10.0:
		return Vector2(1280, 720)
	return s


func _car_y() -> float:
	return _view().y * CAR_Y


func _lane_x(index: int) -> float:
	return _view().x * 0.5 + (float(index) - float(LANES - 1) * 0.5) * LANE_W


func _road_bounds() -> Vector2:
	var mid := _view().x * 0.5
	var half := LANE_W * float(LANES) * 0.5 + 24.0
	return Vector2(mid - half, mid + half)


# ---------------------------------------------------------------------------
# World: biomes that change with distance, roadside rhythm, events, day / night.
# Debug: set biome_force (0..6) then call _make_decor(); set day_force (seconds into
# the DAY_LEN cycle: ~30 day, 120 sunset, 150 night, 184 dawn) to freeze the time of day.
# For sprites drawn outside the world layer (the hero): night_tint() and light_level().
# ---------------------------------------------------------------------------

const BIOME_LEN := 8800.0
const BIOME_COUNT := 7
const B_MEADOW := 0
const B_FOREST := 1
const B_MOUNT := 2
const B_LAKE := 3
const B_VILLAGE := 4
const B_FARM := 5
const B_TOWN := 6
const RHYTHM := 300.0
const RIVER_W := 190.0
const SAND := 130.0
const WALK := 160.0
const FIELD0 := 150.0
const FIELD_W := 110.0
const FIELD_N := 14
const TUFT_T := 3000.0
const FLY_T := 2400.0
const DAY_LEN := 200.0
const FENCES := ["picket", "rail", "guard", "bridge", "hedge"]
## Far hills / near hills per biome: base, wave 1, wave 2 (px above the horizon).
const HILLS := [
	[54.0, 24.0, 12.0, 24.0, 15.0, 7.0],
	[62.0, 16.0, 8.0, 30.0, 10.0, 6.0],
	[50.0, 18.0, 10.0, 28.0, 14.0, 8.0],
	[40.0, 16.0, 8.0, 16.0, 10.0, 5.0],
	[52.0, 22.0, 12.0, 24.0, 14.0, 7.0],
	[44.0, 14.0, 8.0, 20.0, 10.0, 5.0],
	[46.0, 16.0, 8.0, 20.0, 10.0, 6.0],
]
## Mountain peaks on the backdrop: x (fraction of the width), height in px.
const PEAKS := [
	Vector2(0.02, 118.0), Vector2(0.13, 150.0), Vector2(0.26, 104.0), Vector2(0.39, 138.0),
	Vector2(0.52, 112.0), Vector2(0.64, 96.0), Vector2(0.76, 84.0), Vector2(0.88, 104.0), Vector2(1.0, 92.0),
]
## Scenes per biome, by the road and further out: [name, weight]; "" leaves the lot empty, so things
## come in small believable groups with room between them (see _scene).
const NEAR_SCENES := [
	[["", 3], ["tree", 4], ["bushes", 2], ["flowers", 3], ["rock", 1], ["bunny", 1], ["mushrooms", 1]],
	[["", 0.5], ["edge", 8], ["clearing", 2], ["bushes", 1]],
	[["", 2], ["rocks", 3], ["pines", 4], ["alpine", 1]],
	[["", 2], ["beach", 3], ["reeds", 1], ["bushes", 1], ["tree", 2]],
	[["", 3], ["homestead", 5], ["garden", 1], ["orchard", 1]],
	[["", 3], ["sunrow", 3], ["wheat", 2], ["haybales", 1]],
	[["", 6], ["bench", 1], ["hydrant", 1]],
]
const FAR_SCENES := [
	[["", 3], ["copse", 2], ["tree_row", 2], ["lone_tree", 2], ["farmhouse", 1]],
	[["", 0.2], ["woods", 6]],
	[["", 2], ["pine_group", 4], ["boulders", 2], ["cabin", 1], ["waterfall", 1]],
	[["", 4], ["tree_row", 2], ["lone_tree", 1], ["lake_house", 1]],
	[["", 3], ["orchard_far", 2], ["haystacks", 1], ["windmill", 1], ["lone_tree", 1], ["farmhouse", 1]],
	[["", 2], ["pasture", 2], ["flock", 2], ["farmstead", 1], ["hay_far", 1], ["tree_row", 1]],
	[["", 1]],
]
## The meadow's flower field, and the open water on the right of the lake road.
const FIELD_NEAR := [["", 3], ["field_flowers", 2]]
const FIELD_FAR := [["", 4], ["field_tree", 2]]
const WATER_NEAR := [["", 4], ["reeds", 3], ["ducks", 1]]
const WATER_FAR := [["", 4], ["boat", 3], ["buoys", 1], ["islet", 1]]
## Landmark scenes: at most this many per biome stretch (both sides together).
const LANDMARKS := {"windmill": 2, "farmstead": 2, "farmhouse": 2, "cabin": 2, "waterfall": 1, "lake_house": 2, "islet": 2}

var biome_force := -1
var day_t := 24.0
var day_force := -1.0
var day_now := 24.0
var night := 0.0
var warm := 0.0
var grading := false
var grade_mul := Color(1, 1, 1)
var grade_add := Color(0, 0, 0)
var grade_desat := 0.0
var sky_top_now := Color("#46acff")
var sky_mid_now := Color("#9fd6ff")
var sky_bot_now := Color("#d4f0ff")
var bd_a := 0
var bd_b := 0
var bd_t := 1.0
var hill_p := PackedFloat32Array([54, 24, 12, 24, 15, 7])
var lake_w := 0.0
var sky_dots: Array[Vector4] = []
var tufts: Array[Vector4] = []
var flies: Array[Vector4] = []
var draw_list: Array[Dictionary] = []
var road_cols: Array[Color] = []
var fn_sh := 30.0


## 1.0 in full daylight, ~0.6 at night (0.92 at sunset).
func light_level() -> float:
	return 1.0 - 0.4 * night - 0.08 * warm * (1.0 - night)


## Gentle modulate colour for things drawn outside the world layer (hero sprites): warm at sunset,
## moonlit blue at night, but much lighter than the world grade so the hero always stays clear.
func night_tint() -> Color:
	return Color(1, 1, 1).lerp(Color(1.0, 0.9, 0.82), warm * (1.0 - night)).lerp(Color(0.76, 0.81, 1.0), night)


## Name of the biome the hero is driving through (Ukrainian), handy for debugging.
func biome_name() -> String:
	var names: Array[String] = ["Луг", "Ліс", "Гори", "Озеро", "Село", "Ферма", "Місто"]
	return names[_biome_at(_world())]


func _hash(i: int) -> float:
	return fposmod(sin(float(i) * 12.9898 + 78.233) * 43758.5453, 1.0)


func _hump(t: float, c: float, wd: float) -> float:
	return 1.0 - smoothstep(0.0, wd, absf(t - c))


func _seg_biome(k: int) -> int:
	if biome_force >= 0:
		return biome_force
	return posmod(k, BIOME_COUNT)


func _biome_at(w: float) -> int:
	return _seg_biome(floori(w / BIOME_LEN))


func _river_c(k: int) -> float:
	var b := _seg_biome(k)
	if b == B_MEADOW or b == B_FOREST or b == B_VILLAGE or b == B_FARM:
		return (float(k) + 0.62) * BIOME_LEN
	return -1.0e9


## Distance from w to the river crossing of its biome stretch (huge if there is none).
func _river_gap(w: float) -> float:
	var rc := _river_c(floori(w / BIOME_LEN))
	if rc < -1.0e8:
		return 1.0e9
	return absf(w - rc)


func _in_field(w: float) -> bool:
	var k := floori(w / BIOME_LEN)
	if _seg_biome(k) != B_MEADOW:
		return false
	var f := w / BIOME_LEN - float(k)
	return f > 0.14 and f < 0.4


## Backdrop weight of a biome (the backdrop cross-fades as a new biome reaches the horizon).
func _bw(i: int) -> float:
	var v := 0.0
	if bd_a == i:
		v += 1.0 - bd_t
	if bd_b == i:
		v += bd_t
	return v


func _make_world_bits() -> void:
	sky_dots.clear()
	for i in 90:
		sky_dots.append(Vector4(randf(), pow(randf(), 1.4), randf_range(0.8, 2.4), randf() * TAU))
	tufts.clear()
	for i in 130:
		var lat := VERGE + 6.0 + pow(randf(), 1.7) * 1500.0
		tufts.append(Vector4((float(i) + randf()) / 130.0 * TUFT_T, lat, -1.0 if i % 2 == 0 else 1.0, float(randi() % 8)))
	flies.clear()
	for i in 30:
		var side := -1.0 if i % 2 == 0 else 1.0
		flies.append(Vector4(randf() * FLY_T, (40.0 + randf() * 700.0) * side, randf_range(30.0, 150.0), randf() * TAU))


func _update_world(delta: float) -> void:
	if sky_dots.is_empty():
		_make_world_bits()
	day_t = fmod(day_t + delta, DAY_LEN)
	day_now = day_t if day_force < 0.0 else fposmod(day_force, DAY_LEN)
	var t := day_now
	night = smoothstep(114.0, 134.0, t) * (1.0 - smoothstep(172.0, 190.0, t))
	warm = maxf(_hump(t, 119.0, 14.0), _hump(t, 183.0, 12.0))
	grade_mul = Color(1, 1, 1).lerp(Color(1.04, 0.87, 0.78), warm).lerp(Color(0.54, 0.6, 0.9), night)
	grade_add = Color(0, 0, 0).lerp(Color(0.05, 0.02, 0.03), warm).lerp(Color(0.06, 0.07, 0.18), night)
	grade_desat = 0.14 * night
	var top := _tc("sky_top")
	var bot := _tc("sky_bot")
	var mid := top.lerp(bot, 0.55)
	var wk := warm * (1.0 - night * 0.5)
	sky_top_now = top.lerp(Color("#6b7bd6"), wk).lerp(Color("#1f2a66"), night)
	sky_mid_now = mid.lerp(Color("#f49bb6"), wk).lerp(Color("#36458f"), night)
	sky_bot_now = bot.lerp(Color("#ffc27c"), wk).lerp(Color("#5a6ab3"), night)
	var ref := _world() + VIEW_DIST * 0.55
	var k := floori(ref / BIOME_LEN)
	bd_a = _seg_biome(k - 1)
	bd_b = _seg_biome(k)
	bd_t = smoothstep(0.0, 1400.0, ref - float(k) * BIOME_LEN)
	var pa: Array = HILLS[bd_a]
	var pb: Array = HILLS[bd_b]
	for i in 6:
		hill_p[i] = lerpf(float(pa[i]), float(pb[i]), bd_t)
	lake_w = _bw(B_LAKE)


## World colour grading (warm at sunset, moonlit blue at night). Only active while the world draws.
func _g(c: Color) -> Color:
	if paint_white:
		return Color(1, 1, 1, c.a)
	var o := c
	if grading:
		var l := (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) * grade_desat
		var k := 1.0 - grade_desat
		o = Color((c.r * k + l) * grade_mul.r + grade_add.r, (c.g * k + l) * grade_mul.g + grade_add.g,
			(c.b * k + l) * grade_mul.b + grade_add.b, c.a)
	if fog_k > 0.001:
		o = Color(lerpf(o.r, fog_col.r, fog_k), lerpf(o.g, fog_col.g, fog_k), lerpf(o.b, fog_col.b, fog_k), c.a)
	return o


## How deep in the fog something at this distance ahead is (0 = clear, 1 = gone).
func _fog_at(dist: float) -> float:
	var t := clampf((dist - FOG_NEAR) / (FOG_FAR - FOG_NEAR), 0.0, 1.0)
	return t * t * (3.0 - 2.0 * t)


## Everything drawn after this (fills through _g, outlines through ink_col, shadows) fades into the haze.
func _set_fog(dist: float) -> void:
	fog_k = _fog_at(dist)
	ink_col = INK.lerp(fog_col, fog_k)


func _clear_fog() -> void:
	fog_k = 0.0
	ink_col = INK


## How much a window with this wseed glows (they switch on one by one at dusk). wseed < 0: always first.
func _lit(wseed: int) -> float:
	if wseed < 0:
		return clampf(night / 0.25, 0.0, 1.0)
	if posmod(wseed, 7) == 0:
		return 0.0
	var th := 0.12 + 0.45 * _hash(wseed)
	return clampf((night - th) / 0.2, 0.0, 1.0)


## A window inside a sticker: glass by day, warm light at night.
func _win(r: Rect2, rad: float, wseed: int) -> void:
	if ink:
		_rbox(r.grow(ink_w), rad + ink_w, ink_col)
		return
	var on := _lit(wseed)
	if on > 0.01:
		_oval(r.get_center(), r.size.x, r.size.y, Color(1, 0.8, 0.35, 0.4 * on))
	_rbox(r, rad, _g(GLASS).lerp(Color("#ffd668"), on))
	if on < 0.6:
		var x := r.position.x + r.size.x * 0.3
		draw_line(Vector2(x, r.position.y + 2.0), Vector2(x, r.end.y - 2.0), Color(1, 1, 1, 0.6 * (1.0 - on)), maxf(1.5, r.size.x * 0.12))


## Filled polygon: a cheap primitive for triangles / convex quads, a real polygon otherwise.
func _fill(pts: PackedVector2Array, col: Color) -> void:
	var n := pts.size()
	if n == 3 or (n == 4 and _convex4(pts)):
		draw_primitive(pts, PackedColorArray([col]), PackedVector2Array())
	elif n == 4:
		var cc := PackedColorArray([col])
		draw_primitive(PackedVector2Array([pts[0], pts[1], pts[2]]), cc, PackedVector2Array())
		draw_primitive(PackedVector2Array([pts[0], pts[2], pts[3]]), cc, PackedVector2Array())
	else:
		draw_colored_polygon(pts, col)


func _snowtop(c: Vector2, r: float) -> void:
	_oval(c + Vector2(0, -r * 0.45), r * 0.82, r * 0.48, _g(Color("#fbfdff")))


func _grass() -> Color:
	return _tc("verge").lerp(Color("#3d9a4c"), 0.4)


func _flower_pts(c: Vector2, ro: float, ri: float, n: int) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in n * 2:
		var a := float(i) * PI / float(n)
		pts.append(c + Vector2(cos(a), sin(a)) * (ro if i % 2 == 0 else ri))
	return pts


# --- Sky -------------------------------------------------------------------

func _sky_path(k: float, h: float) -> Vector2:
	var kk := clampf(k, 0.0, 1.0)
	var low := h + 56.0
	return Vector2(vs.x * lerpf(0.6, 0.95, kk), low - (low - 84.0) * pow(sin(PI * kk), 0.45))


func _draw_sky_stars(h: float) -> void:
	if night < 0.02:
		return
	for i in sky_dots.size():
		var sd := sky_dots[i]
		var p := Vector2(fposmod(sd.x * vs.x + lay_sh, vs.x) - lay_sh, 8.0 + sd.y * (h - 30.0))
		var tw := 0.55 + 0.45 * sin(clock * (1.2 + sd.z) + sd.w)
		var a := night * tw
		if i % 9 == 0:
			_sparkle(p, 4.0 + sd.z * 2.2, Color(1, 1, 0.85, a))
		else:
			_dot(p, sd.z, Color(1, 1, 0.92, a))
	var cyc := fmod(clock, 7.0)
	if cyc < 0.9 and night > 0.5:
		var n := floori(clock / 7.0)
		var start := Vector2(vs.x * (0.08 + 0.45 * _hash(n)), 20.0 + 60.0 * _hash(n + 9))
		var dir := Vector2(1.0, 0.35).normalized()
		var head := start + dir * cyc * 420.0
		var a2 := night * (1.0 - cyc / 0.9)
		draw_line(head - dir * 80.0, head, Color(1, 1, 0.9, 0.5 * a2), 3.0)
		_sparkle(head, 8.0, Color(1, 1, 0.9, a2))


func _draw_sun_moon(h: float) -> void:
	var ks := fposmod(day_now - 184.0, DAY_LEN) / 142.0
	# The sun and moon are too far away to slide with the bends (only the camera pan moves them).
	var sw := Vector2(lay_sw, 0.0)
	if ks <= 1.0:
		var sun := _sky_path(ks, h) + sw
		var gl := Color(1, 0.95, 0.6).lerp(Color(1, 0.62, 0.38), warm)
		_dot(sun, 92, Color(gl, 0.18))
		_dot(sun, 66, Color(gl, 0.22))
		_sticker(_d_sun, sun, 0.0, Vector2.ONE, 3.5)
	var km := (day_now - 124.0) / 70.0
	if km >= 0.0 and km <= 1.0:
		var moon := _sky_path(km, h) + sw
		_dot(moon, 90, Color(0.85, 0.9, 1, 0.1))
		_dot(moon, 62, Color(0.92, 0.94, 1, 0.16))
		_sticker(_d_moon, moon, sin(clock * 0.9) * 0.08, Vector2.ONE, 3.5)


func _d_moon() -> void:
	_c(Vector2.ZERO, 36.0, Color("#ffe9a6"))
	_c(Vector2(2, 3), 31.0, Color("#fff4cc"))
	_poly(PackedVector2Array([
		Vector2(-35, -10), Vector2(-25, -32), Vector2(-4, -45), Vector2(20, -47), Vector2(40, -39),
		Vector2(55, -20), Vector2(60, 0), Vector2(50, -8), Vector2(36, -23), Vector2(30, -14),
	]), Color("#7b83f2"))
	_cap(Vector2(-34, -11), Vector2(31, -16), 6.0, Color("#fffaf0"))
	_c(Vector2(60, 4), 8.0, Color("#fffaf0"))
	if ink:
		return
	_dot(Vector2(-6, -28), 3.0, Color(1, 1, 1, 0.8))
	_dot(Vector2(18, -36), 2.6, Color(1, 1, 1, 0.8))
	_dot(Vector2(40, -26), 2.2, Color(1, 1, 1, 0.8))
	_dot(Vector2(18, 16), 5.0, Color("#f3dd96"))
	_dot(Vector2(-20, 14), 3.5, Color("#f3dd96"))
	_dot(Vector2(24, 2), 2.5, Color("#f3dd96"))
	draw_arc(Vector2(-12, 0), 6.0, 0.35, PI - 0.35, 10, EYE, 3.2)
	draw_arc(Vector2(12, 0), 6.0, 0.35, PI - 0.35, 10, EYE, 3.2)
	draw_arc(Vector2(0, 10), 7.0, 0.45, PI - 0.45, 10, EYE, 3.0)
	_dot(Vector2(-22, 10), 5.0, Color(1, 0.5, 0.6, 0.4))
	_dot(Vector2(22, 10), 5.0, Color(1, 0.5, 0.6, 0.4))
	# Sleepy "z z" floating up.
	for i in 2:
		var t := fmod(clock * 0.35 + float(i) * 0.5, 1.0)
		var zc := Vector2(-44.0 - t * 18.0, -30.0 - t * 34.0)
		var zs := 5.0 + float(i) * 2.0
		var za := Color(1, 1, 1, 0.9 * sin(t * PI))
		draw_polyline(PackedVector2Array([zc + Vector2(-zs, -zs), zc + Vector2(zs, -zs), zc + Vector2(-zs, zs), zc + Vector2(zs, zs)]), za, 2.5)


# --- Backdrop --------------------------------------------------------------

func _hfar(x: float) -> float:
	var flat := 1.0 - lake_w * 0.88 * smoothstep(vs.x * 0.5, vs.x * 0.68, x - lay_sw)
	return _horizon() - (hill_p[0] + hill_p[1] * sin(x * 0.0062 + 1.3) + hill_p[2] * sin(x * 0.017 + 0.4)) * flat


func _hnear(x: float) -> float:
	var flat := 1.0 - lake_w * 0.95 * smoothstep(vs.x * 0.5, vs.x * 0.62, x - lay_sw)
	return _horizon() - (hill_p[3] + hill_p[4] * sin(x * 0.0105 + 2.0) + hill_p[5] * sin(x * 0.029 + 1.0)) * flat


## Mountain range height at x; it repeats every screen width, so the slid backdrop never runs out.
func _peak_h(x: float) -> float:
	var w := vs.x
	var xm := fposmod(x, w)
	var best := 0.0
	for pk: Vector2 in PEAKS:
		# Distance to the nearest repeat of this peak (xm and pk.x * w both lie in [0, w]).
		var dx := absf(xm - pk.x * w)
		dx = minf(dx, w - dx)
		best = maxf(best, pk.y - dx * 1.25)
	return best


func _draw_peaks(h: float, a: float) -> void:
	var rock := _g(_tc("hill_far").lerp(Color("#7b88b6"), 0.62))
	var lit := _g(_tc("hill_far").lerp(Color("#a6b1d8"), 0.55))
	var snow := _g(Color("#f6f9ff"))
	rock.a = a
	lit.a = a
	snow.a = a
	var pts := PackedVector2Array()
	var x0 := _lx0(12.0)
	var x1 := _lx1()
	var x := x0
	while x <= x1 + 12.0:
		pts.append(Vector2(x, h - _peak_h(x)))
		x += 12.0
	_fill_under(pts, h + 6.0, rock)
	var winter := _season() == "snow"
	var tops: Array[Vector2] = []
	var j0 := floori(x0 / vs.x) - 1
	var j1 := ceili(x1 / vs.x)
	for pk: Vector2 in PEAKS:
		for j in range(j0, j1 + 1):
			var tx := pk.x + float(j)
			if tx * vs.x > x0 - pk.y and tx * vs.x < x1 + pk.y:
				tops.append(Vector2(tx, pk.y))
	for pk: Vector2 in tops:
		var px := pk.x * vs.x
		var ph := pk.y
		if _peak_h(px) > ph + 0.5:
			continue
		var top := Vector2(px, h - ph)
		_fill(PackedVector2Array([top, Vector2(px - ph * 0.8, h), Vector2(px - ph * 0.12, h)]), lit)
		var c := ph * (0.45 if winter else 0.28)
		_fill(PackedVector2Array([
			top, top + Vector2(c * 0.8, c), top + Vector2(c * 0.38, c * 0.78), top + Vector2(0, c * 1.02),
			top + Vector2(-c * 0.4, c * 0.76), top + Vector2(-c * 0.8, c),
		]), snow)


## Fills the area under a left-to-right top edge down to y = bottom as one ready-made triangle strip,
## so the renderer does not triangulate a long backdrop polygon every frame.
func _fill_under(top: PackedVector2Array, bottom: float, col: Color) -> void:
	var n := top.size()
	if n < 2:
		return
	var pts := PackedVector2Array()
	pts.resize(n * 2)
	var idx := PackedInt32Array()
	idx.resize((n - 1) * 6)
	for i in n:
		var t := top[i]
		pts[i * 2] = t
		pts[i * 2 + 1] = Vector2(t.x, bottom)
	for i in n - 1:
		var a := i * 2
		var k := i * 6
		idx[k] = a
		idx[k + 1] = a + 1
		idx[k + 2] = a + 2
		idx[k + 3] = a + 1
		idx[k + 4] = a + 3
		idx[k + 5] = a + 2
	var cols := PackedColorArray()
	cols.resize(n * 2)
	cols.fill(col)
	RenderingServer.canvas_item_add_triangle_array(get_canvas_item(), idx, pts, cols)


func _treeline(far: bool, a: float) -> void:
	var col := _g(Color("#2f8f5b").lerp(_leaf(0), 0.4).lerp(_tc("hill_far" if far else "hill_near"), 0.42 if far else 0.22))
	col.a = a
	var pts := PackedVector2Array()
	var step := 12.0 if far else 17.0
	var x0 := _lx0(step)
	var x1 := _lx1()
	var x := x0
	# Tree index from the layer x, so each tree keeps its height while the backdrop slides.
	var i := roundi(x0 / step)
	while x <= x1:
		var base := _hfar(x) if far else _hnear(x)
		var th := (8.0 + 8.0 * _hash(i)) if far else (14.0 + 12.0 * _hash(i + 77))
		pts.append(Vector2(x, base + 4.0))
		pts.append(Vector2(x + step * 0.5, base - th))
		x += step
		i += 1
	_fill_under(pts, _horizon() + 6.0, col)


func _far_village(a: float) -> void:
	var xs: Array[float] = [0.06, 0.15, 0.3, 0.37, 0.65, 0.73, 0.83, 0.95]
	var roofs: Array[Color] = [Color("#ff5d5d"), Color("#4a90e2"), Color("#ff8a3d"), Color("#8e6bd8")]
	var hf := _tc("hill_far")
	var wall := _g(Color("#fff1d6").lerp(hf, 0.3))
	wall.a = a
	for i in xs.size():
		var x := _wrap_x(xs[i] * vs.x, 30.0)
		var by := _hfar(x) + 5.0
		var roof := _g(roofs[i % roofs.size()].lerp(hf, 0.3))
		roof.a = a
		draw_rect(Rect2(x - 8, by - 12, 16, 12), wall)
		_fill(PackedVector2Array([Vector2(x - 11, by - 11), Vector2(x + 11, by - 11), Vector2(x, by - 21)]), roof)
		if night > 0.1:
			draw_rect(Rect2(x - 3, by - 8, 4, 4), Color(1, 0.85, 0.4, a * night))
	var cx := _wrap_x(vs.x * 0.22, 30.0)
	var cy := _hfar(cx) + 5.0
	draw_rect(Rect2(cx - 6, cy - 30, 12, 30), wall)
	var dome := _g(Color("#ffd23f").lerp(hf, 0.25))
	dome.a = a
	_dot(Vector2(cx, cy - 32), 7.0, dome)
	draw_line(Vector2(cx, cy - 38), Vector2(cx, cy - 48), dome, 2.0)


func _far_windmill(a: float) -> void:
	var x := _wrap_x(vs.x * 0.86, 40.0)
	var by := _hnear(x) + 3.0
	var col := _g(Color("#fff1d6").lerp(_tc("hill_near"), 0.2))
	col.a = a
	_fill(PackedVector2Array([Vector2(x - 8, by), Vector2(x + 8, by), Vector2(x + 5, by - 34), Vector2(x - 5, by - 34)]), col)
	var roof := _g(Color("#d9543f"))
	roof.a = a
	_fill(PackedVector2Array([Vector2(x - 7, by - 33), Vector2(x + 7, by - 33), Vector2(x, by - 42)]), roof)
	var c := Vector2(x, by - 34)
	for i in 4:
		var ang := clock * 1.1 + float(i) * PI * 0.5
		draw_line(c, c + Vector2(cos(ang), sin(ang)) * 22.0, col, 3.0)


func _far_farm(a: float) -> void:
	for spec: Vector2 in [Vector2(0.18, 1.0), Vector2(0.8, 0.8)]:
		var x := _wrap_x(spec.x * vs.x, 50.0)
		var k := spec.y
		var by := _hnear(x) + 4.0
		var red := _g(Color("#d9443a").lerp(_tc("hill_near"), 0.2))
		red.a = a
		_fill(PackedVector2Array([
			Vector2(x - 16 * k, by), Vector2(x + 16 * k, by), Vector2(x + 16 * k, by - 16 * k),
			Vector2(x, by - 26 * k), Vector2(x - 16 * k, by - 16 * k),
		]), red)
		var silo := _g(Color("#d3d9e2"))
		silo.a = a
		draw_rect(Rect2(x + 18 * k, by - 30 * k, 9 * k, 30 * k), silo)
		_dot(Vector2(x + 22.5 * k, by - 30 * k), 4.5 * k, silo)
		if night > 0.1:
			draw_rect(Rect2(x - 3 * k, by - 14 * k, 6 * k, 5 * k), Color(1, 0.85, 0.4, a * night))


func _skyline(h: float, a: float) -> void:
	var pal: Array[Color] = [
		Color("#ff9aa2"), Color("#ffd166"), Color("#8fd3ff"), Color("#b5e48c"), Color("#c9a7ff"), Color("#ffb47a"),
	]
	var bx := -PAR_M
	var i := 0
	while bx < vs.x + PAR_M:
		var bw := 30.0 + 24.0 * _hash(i * 3 + 1)
		var center := 1.0 - clampf(absf(bx - vs.x * 0.5) / (vs.x * 0.55), 0.0, 1.0)
		var bh := (22.0 + 40.0 * _hash(i * 5 + 2)) * (0.8 + 0.7 * center)
		# The row repeats round as the backdrop slides (the seam stays past the screen edge).
		var x := _wrap_x(bx, PAR_M)
		var col := _g(pal[i % pal.size()]).lerp(sky_bot_now, 0.42)
		col.a = a
		var top := h + 4.0 - bh
		draw_rect(Rect2(x, top, bw - 3.0, bh), col)
		if i % 4 == 1:
			draw_line(Vector2(x + bw * 0.5, top), Vector2(x + bw * 0.5, top - 10.0), col, 2.0)
		if night > 0.05:
			var wc := Color(1.0, 0.86, 0.45, a * night * 0.9)
			var rows := int((bh - 10.0) / 11.0)
			for r in rows:
				for c in 2:
					if _hash(i * 31 + r * 7 + c) > 0.4:
						draw_rect(Rect2(x + 5.0 + float(c) * (bw - 16.0) * 0.6, top + 6.0 + float(r) * 11.0, 4.0, 5.0), wc)
		bx += bw
		i += 1


# --- Ground ----------------------------------------------------------------

func _side_quad(b: Vector2, o0: float, o1: float, d0: float, d1: float, col: Color, side: int = 0) -> void:
	if side <= 0:
		_quad(b.x - o1, b.x - o0, d0, d1, col)
	if side >= 0:
		_quad(b.y + o0, b.y + o1, d0, d1, col)


func _draw_biome_ground(w: float, d_lo: float, b: Vector2) -> void:
	var k0 := floori((w + d_lo) / BIOME_LEN)
	var k1 := floori((w + VIEW_DIST * 2.5) / BIOME_LEN)
	for k in range(k0, k1 + 1):
		var a := maxf(d_lo, float(k) * BIOME_LEN - w)
		var z := minf(float(k + 1) * BIOME_LEN - w, 60000.0)
		if k == k1:
			z = 60000.0
		if z > a:
			_ground_run(_seg_biome(k), k, a, z, b, w)


func _ground_run(bi: int, k: int, a: float, z: float, b: Vector2, w: float) -> void:
	var far := 14000.0
	var snow := _season() == "snow"
	match bi:
		B_FOREST:
			var c := _g(_tc("ground").lerp(_tc("verge"), 0.75))
			c.a = 0.55
			_side_quad(b, VERGE + 60.0, far, a, z, c)
		B_MOUNT:
			var c := _g(_tc("ground").lerp(Color("#9fae9c"), 0.08 if snow else 0.32))
			c.a = 0.6
			_side_quad(b, VERGE + 40.0, far, a, z, c)
		B_FARM:
			var ca := _g(_tc("field_a"))
			var cb := _g(_tc("field_b"))
			ca.a = 0.92
			cb.a = 0.92
			for i in FIELD_N:
				var o0 := FIELD0 + float(i) * FIELD_W
				_side_quad(b, o0, o0 + FIELD_W - 10.0, a, z, ca if i % 2 == 0 else cb)
		B_MEADOW:
			var fa := maxf(a, (float(k) + 0.14) * BIOME_LEN - w)
			var fz := minf(z, (float(k) + 0.4) * BIOME_LEN - w)
			if fz <= fa:
				return
			var pal: Array[Color] = [Color("#ff5a6e"), Color("#ffd84a"), Color("#ff8fc8"), Color("#b88cff"), Color("#ff9f45")]
			match _season():
				"leaves":
					pal = [Color("#f08a3c"), Color("#e85d3a"), Color("#f5c04a"), Color("#c8553d")]
				"snow":
					pal = [Color("#ffffff"), Color("#eef5fc")]
			for i in 12:
				var o0 := 140.0 + float(i) * 96.0
				var col := _g(pal[(i + k) % pal.size()])
				col.a = 0.94
				_side_quad(b, o0, o0 + 74.0, fa, fz, col)
		B_LAKE:
			var sand := _g(_tc("sand"))
			sand.a = 0.95
			_side_quad(b, VERGE, VERGE + 90.0, a, z, sand, -1)
			_side_quad(b, VERGE, VERGE + SAND, a, z, sand, 1)
			var wat := _g(_tc("water"))
			_side_quad(b, VERGE + SAND, far, a, z, wat, 1)
			var deep := wat.darkened(0.08)
			_side_quad(b, VERGE + SAND + 300.0, far, a, z, deep, 1)
			var foam := _g(Color(1, 1, 1, 0.8))
			_side_quad(b, VERGE + SAND - 3.0, VERGE + SAND + 7.0, a, z, foam, 1)
		B_VILLAGE:
			var path := _g(_tc("sand").lerp(Color("#d9b27a"), 0.12 if snow else 0.5))
			path.a = 0.9
			_side_quad(b, VERGE + 150.0, VERGE + 186.0, a, z, path, -1)
		B_TOWN:
			var pav := _g(Color("#e2d9cf").lerp(Color("#f4f8fc"), 0.65 if snow else 0.0))
			var line := _g(Color("#bfb3a6"))
			_side_quad(b, VERGE, VERGE + WALK, a, z, pav)
			_side_quad(b, VERGE, VERGE + 8.0, a, z, line)
			_side_quad(b, VERGE + WALK - 6.0, VERGE + WALK, a, z, line)
			var tz := minf(z, 1400.0)
			var dd := ceilf((w + a) / 80.0) * 80.0 - w
			while dd < tz:
				_side_quad(b, VERGE, VERGE + WALK, dd, dd + 3.0, line)
				dd += 80.0


func _draw_rivers(w: float, d_lo: float, b: Vector2, run: bool) -> void:
	var k0 := floori((w + d_lo - RIVER_W) / BIOME_LEN)
	var k1 := floori((w + VIEW_DIST * 1.6) / BIOME_LEN)
	var hw := RIVER_W * 0.5
	var winter := _season() == "snow"
	for k in range(k0, k1 + 1):
		var rc := _river_c(k)
		if rc < -1.0e8:
			continue
		var dc := rc - w
		if dc + hw + 50.0 < d_lo or dc - hw > VIEW_DIST * 1.6:
			continue
		var big := 16000.0
		var bank := _g(_tc("sand").lerp(_tc("verge"), 0.35))
		var wat := _g(_tc("water"))
		_quad(-big, big, maxf(d_lo, dc - hw - 22.0), dc + hw + 22.0, bank)
		var w0 := maxf(d_lo, dc - hw)
		if dc + hw > w0:
			_quad(-big, big, w0, dc + hw, wat)
			_quad(-big, big, maxf(d_lo, dc - hw * 0.4), maxf(d_lo, dc + hw * 0.4), wat.darkened(0.06))
		var wl := Color(1, 1, 1, 0.6)
		for i in 12:
			var dd := dc + (float(i % 3) - 1.0) * hw * 0.55
			if dd < d_lo + 4.0:
				continue
			var flow := 0.0 if winter else clock * 50.0
			var xf := fposmod(float(i) * 263.0 + flow, 2400.0) - 1200.0 + vs.x * 0.5
			if xf > b.x - 80.0 and xf < b.y + 40.0:
				continue
			var s := _scale_at(dd)
			draw_line(_proj(xf, dd), _proj(xf + (60.0 if winter else 46.0), dd + (20.0 if winter else 0.0)), wl, maxf(1.0, 3.0 * s))
		# The bridge: wooden deck, then the road again with its kerbs and dashes.
		var dk0 := maxf(d_lo, dc - hw - 40.0)
		var dk1 := dc + hw + 40.0
		_quad(b.x - 28.0, b.y + 28.0, dk0, dk1, _g(Color("#b98a5a")))
		_quad(b.x - 28.0, b.y + 28.0, maxf(d_lo, dk1 - 8.0), dk1, _g(Color("#8f6440")))
		_quad(b.x, b.y, dk0, dk1, road_cols[0])
		_quad(b.x, b.x + KERB, dk0, dk1, road_cols[2])
		_quad(b.y - KERB, b.y, dk0, dk1, road_cols[2])
		for i in range(1, LANES):
			var lx := (_lane_x(i - 1) + _lane_x(i)) * 0.5
			if run:
				continue
			var q0 := maxf(dk0, dc - 70.0)
			if dc + 10.0 > q0:
				_quad(lx - 7.0, lx + 7.0, q0, dc + 10.0, road_cols[4])


## A grass tuft: three blades on a low base, split into five triangles.
const TUFT_SHAPE: Array[Vector2] = [Vector2(-7, 0), Vector2(-5, -10), Vector2(-1.5, -2), Vector2(1, -13),
	Vector2(3, -2), Vector2(6, -9), Vector2(7, 0)]
const TUFT_TRIS: Array[int] = [0, 1, 2, 2, 3, 4, 4, 5, 6, 0, 2, 4, 0, 4, 6]
var tuft_pts := PackedVector2Array()
var tuft_idx := PackedInt32Array()
var tuft_cols := PackedColorArray()
var tuft_tops: Array = []


## A leaf by a tuft (same ellipse as _leaf_shape: rx = r, ry = r / 2, turned by rot), added to the batch as a fan.
func _tuft_oval(c: Vector2, r: float, rot: float, col: Color) -> void:
	var ax := Vector2(cos(rot), sin(rot)) * r
	var ay := Vector2(-ax.y, ax.x) * 0.5
	var i0 := tuft_pts.size()
	tuft_pts.append(c)
	tuft_cols.append(col)
	for i in 12:
		var a := TAU * float(i) / 12.0
		tuft_pts.append(c + ax * cos(a) + ay * sin(a))
		tuft_cols.append(col)
	for i in 12:
		tuft_idx.append(i0)
		tuft_idx.append(i0 + 1 + i)
		tuft_idx.append(i0 + 1 + (i + 1) % 12)


func _draw_tufts(w: float, b: Vector2) -> void:
	var se := _season()
	var grass := _g(_tc("verge").darkened(0.15))
	var flower_cols: Array[Color] = [Color("#ffffff"), Color("#ffe14a"), Color("#ff8fb8")]
	for t in tufts:
		var wp := t.x + TUFT_T * ceilf((w - 200.0 - t.x) / TUFT_T)
		var dist := wp - w
		if dist > 2600.0:
			continue
		var s := _scale_at(dist)
		var lat := t.y
		var x := b.x - lat if t.z < 0.0 else b.y + lat
		var p := _proj(x, dist)
		if p.x < -30.0 or p.x > vs.x + 30.0 or p.y > vs.y + 30.0:
			continue
		if _river_gap(wp) < RIVER_W * 0.5 + 30.0:
			continue
		var bi := _biome_at(wp)
		var v := int(t.w)
		var sz := s * (1.2 + 0.15 * float(v % 3))
		if bi == B_LAKE and t.z > 0.0 and lat > VERGE + SAND + 10.0:
			if se == "snow":
				draw_line(p + Vector2(-14, 0) * sz, p + Vector2(10, 3) * sz, Color(1, 1, 1, 0.7), maxf(1.0, 2.0 * s))
			else:
				var bob := sin(clock * 2.0 + float(v)) * 3.0 * s
				draw_arc(p + Vector2(0, bob), 12.0 * sz, PI + 0.5, TAU - 0.5, 6, Color(1, 1, 1, 0.7), maxf(1.0, 3.0 * s))
			continue
		if bi == B_LAKE and lat < VERGE + (SAND if t.z > 0.0 else 90.0):
			continue
		if bi == B_TOWN and lat < VERGE + WALK + 10.0:
			continue
		if bi == B_FARM and lat > FIELD0 - 10.0 and lat < FIELD0 + FIELD_W * FIELD_N:
			continue
		if _in_field(wp) and lat > 130.0 and lat < 1300.0:
			continue
		if se == "snow":
			_oval(p, 10.0 * sz, 3.6 * sz, _g(Color("#ffffff")))
			if v % 3 == 0:
				_sparkle(p + Vector2(0, -6.0 * sz), 4.0 * sz * (0.6 + 0.4 * sin(clock * 3.0 + float(v))), Color(1, 1, 1, 0.9))
			continue
		if bi == B_MOUNT and v % 2 == 0:
			_oval(p + Vector2(0, -2) * sz, 7.0 * sz, 4.0 * sz, _g(Color("#a9b3c2")))
			continue
		# All tufts go out as one triangle batch at the end; their leaves and flowers are drawn after it.
		var i0 := tuft_pts.size()
		for k in TUFT_SHAPE:
			tuft_pts.append(p + k * sz)
			tuft_cols.append(grass)
		for k in TUFT_TRIS:
			tuft_idx.append(i0 + k)
		if se == "leaves" and v % 2 == 0:
			var lc := _g(Color("#e8822a") if v % 4 == 0 else Color("#f2a93b"))
			_tuft_oval(p + Vector2(8, -2) * sz, 5.0 * sz, float(v), lc.darkened(0.25))
			_tuft_oval(p + Vector2(8, -2) * sz, 5.0 * sz * 0.72, float(v), lc)
		elif (bi == B_MEADOW or bi == B_VILLAGE) and v % 3 == 0:
			tuft_tops.append([p + Vector2(1, -14) * sz, 2.6 * sz, _g(flower_cols[v % flower_cols.size()])])
	if not tuft_idx.is_empty():
		RenderingServer.canvas_item_add_triangle_array(get_canvas_item(), tuft_idx, tuft_pts, tuft_cols)
	for t in tuft_tops:
		_dot(t[0], t[1], t[2])
	tuft_pts.clear()
	tuft_cols.clear()
	tuft_idx.clear()
	tuft_tops.clear()


# --- Night lights ----------------------------------------------------------

func _draw_beams() -> void:
	if night < 0.03:
		return
	var cp := Vector2(car_x + edge, _car_y())
	_oval(cp + Vector2(0, 30), 120.0, 40.0, Color(1, 0.9, 0.6, 0.14 * night))
	if bool(_hero().run):
		return
	var a := night * 0.42
	var near_c := Color(1, 0.93, 0.62, a)
	var far_c := Color(1, 0.93, 0.62, 0.0)
	for sx in [-1.0, 1.0]:
		var o := cp + Vector2(22.0 * float(sx), -60.0)
		var fx := cp.x + 40.0 * float(sx)
		draw_polygon(PackedVector2Array([o + Vector2(-11, 0), o + Vector2(11, 0), _proj(fx + 150.0, 1000.0), _proj(fx - 150.0, 1000.0)]),
			PackedColorArray([near_c, near_c, far_c, far_c]))


func _draw_fireflies() -> void:
	if night < 0.05 or _season() == "snow":
		return
	var w := _world()
	var b := _road_bounds()
	for f in flies:
		var wp := f.x + FLY_T * ceilf((w - 150.0 - f.x) / FLY_T)
		var dist := wp - w
		var s := _scale_at(dist)
		var lat := absf(f.y)
		var x := b.x - lat if f.y < 0.0 else b.y + lat
		x += sin(clock * 0.7 + f.w) * 30.0
		var p := _proj(x, dist) + Vector2(0, -(f.z + sin(clock * 1.3 + f.w) * 14.0) * s)
		if p.x < -20.0 or p.x > vs.x + 20.0:
			continue
		var pulse := 0.5 + 0.5 * sin(clock * 3.0 + f.w * 3.0)
		var a := night * pulse
		_dot(p, 12.0 * s + 3.0, Color(1, 0.95, 0.4, 0.22 * a))
		_dot(p, 3.0 * s + 1.2, Color(1, 1, 0.7, a))


# --- Decor: what grows where -----------------------------------------------

## Roadside rhythm (fences, poles, lamps, street fronts), rebuilt every frame from world position.
func _rhythm(list: Array[Dictionary], w: float) -> void:
	var k0 := floori((w - 250.0) / RHYTHM)
	var k1 := floori((w + VIEW_DIST) / RHYTHM)
	for k in range(k0, k1 + 1):
		var wk := float(k) * RHYTHM
		var mid := wk + RHYTHM * 0.5
		var bi := _biome_at(mid)
		var wet := _river_gap(mid) < RIVER_W * 0.5 + RHYTHM * 0.5 + 40.0
		var m := posmod(k, 20)
		match bi:
			B_MEADOW:
				if not wet and not _in_field(mid):
					if m < 4:
						_fence2(list, "rail", wk, VERGE + 40.0, k)
					elif m >= 10 and m < 13:
						_fence2(list, "hedge", wk, VERGE + 40.0, k)
				if posmod(k, 2) == 0 and not wet:
					_post(list, "marker", wk, 1 if posmod(k, 4) == 0 else -1, VERGE * 0.5, 0)
			B_FOREST:
				if not wet:
					_post(list, "marker", wk, 1 if posmod(k, 2) == 0 else -1, VERGE * 0.5, 0)
			B_MOUNT:
				list.append({"kind": "guard", "w": wk, "wb": wk + RHYTHM, "side": 1, "off": 22.0, "tint": 0})
				if posmod(k, 2) == 0:
					_post(list, "marker", wk, -1, VERGE * 0.5, 0)
			B_LAKE:
				if posmod(k, 2) == 0:
					_post(list, "lamp", wk, -1, VERGE + 24.0, 1)
			B_VILLAGE:
				if not wet and posmod(k, 7) < 5:
					_fence2(list, "picket", wk, VERGE + 34.0, floori(float(k) / 7.0))
				if posmod(k, 2) == 0 and not wet:
					_post(list, "pole", wk + 2.0, -1, VERGE + 100.0, 0)
			B_FARM:
				if not wet and posmod(k, 9) < 6:
					_fence2(list, "rail", wk, VERGE + 40.0, k)
				if posmod(k, 2) == 1 and not wet:
					_post(list, "marker", wk, 1 if posmod(k, 4) == 1 else -1, VERGE * 0.5, 0)
			B_TOWN:
				_post(list, "building", wk + 60.0, -1, 300.0, posmod(k * 7 + 3, 16))
				_post(list, "building", wk + 210.0, 1, 300.0, posmod(k * 5 + 1, 16))
				_post(list, "lamp", wk, -1 if posmod(k, 2) == 0 else 1, VERGE + 22.0, 0)
				if posmod(k, 2) == 1:
					_post(list, "tree_pot", wk + 150.0, 1 if posmod(k, 4) == 1 else -1, VERGE + 118.0, posmod(k, 5))
				if posmod(k, 8) == 4:
					list.append({"kind": "bunting", "w": wk + 100.0, "side": 0, "off": 0.0, "tint": 0, "s": 1.0})
	# Events: bridges over rivers, a stone viaduct with a little train in the mountains.
	var e0 := floori((w - 400.0) / BIOME_LEN)
	var e1 := floori((w + VIEW_DIST) / BIOME_LEN)
	for k in range(e0, e1 + 1):
		var rc := _river_c(k)
		if rc > -1.0e8 and rc - w > -400.0 and rc - w < VIEW_DIST + 200.0:
			var hw := RIVER_W * 0.5 + 34.0
			for sd in [-1, 1]:
				list.append({"kind": "bridge", "w": rc - hw, "wb": rc + hw, "side": sd, "off": 14.0, "tint": 0})
		if _seg_biome(k) == B_LAKE:
			var lw := (float(k) + 0.5) * BIOME_LEN
			if lw - w > -300.0 and lw - w < VIEW_DIST:
				list.append({"kind": "lighthouse", "w": lw, "side": 1, "off": 1150.0, "tint": 0, "s": 1.25})
		if _seg_biome(k) == B_MOUNT:
			var vw := (float(k) + 0.45) * BIOME_LEN
			if vw - w > -300.0 and vw - w < VIEW_DIST:
				list.append({"kind": "viaduct", "w": vw, "side": 0, "off": 0.0, "tint": 0, "s": 1.0})


func _fence2(list: Array[Dictionary], kind: String, wk: float, off: float, wseed: int) -> void:
	for sd in [-1, 1]:
		list.append({"kind": kind, "w": wk, "wb": wk + RHYTHM, "side": sd, "off": off, "tint": posmod(wseed, 4)})


func _post(list: Array[Dictionary], kind: String, wk: float, side: int, off: float, tint: int) -> void:
	list.append({"kind": kind, "w": wk, "side": side, "off": off, "tint": tint, "s": 1.0, "ph": float(tint)})


func _draw_thing(d: Dictionary, w: float, b: Vector2, winter: bool) -> void:
	var kind := str(d.kind)
	if kind in FENCES:
		_draw_fence(d, w, b)
		return
	if kind == "grove":
		_draw_grove(d, w, b, winter)
		return
	var dist := float(d.w) - w
	if dist < -260.0 or dist > VIEW_DIST:
		return
	var s := _scale_at(dist)
	var side := int(d.side)
	var x := vs.x * 0.5
	if side != 0:
		x = b.x - float(d.off) if side < 0 else b.y + float(d.off)
	var p := _proj(x, dist)
	var sc := s * float(d.get("s", 1.0))
	if side != 0 and (p.x < -260.0 * sc or p.x > vs.x + 260.0 * sc):
		return
	if p.y - 320.0 * sc > vs.y:
		return
	var fc := _decor_fc(d, kind, -1, winter)
	var fn: Callable = fc[1]
	if not fn.is_valid():
		return
	fn_sh = fc[2]
	var line := clampf(3.4 * s, 0.0, 3.4)
	if fn_sh > 0.0:
		_shadow(p + Vector2(0, 2.0 * sc), fn_sh * sc, fn_sh * 0.28 * sc, 0.16)
	var fx := sc
	if bool(d.get("flip", false)):
		fx = -sc
	if kind == "lamp":
		fx = sc if side < 0 else -sc
	var rot := 0.0
	if kind == "boat" or kind == "buoy" or kind == "duck":
		var ph := float(d.get("ph", 0.0))
		rot = sin(clock * 1.3 + ph) * 0.06
		p.y += sin(clock * 1.7 + ph) * 2.0 * sc
	if not _imp_try(fn, p, rot, Vector2(fx, sc), fc[3]):
		_sticker(fn, p, rot, Vector2(fx, sc), line)
	if kind == "pole":
		_wires(x, dist, s)


func _draw_grove(d: Dictionary, w: float, b: Vector2, winter: bool) -> void:
	var bi := int(d.get("biome", B_FOREST))
	var tint := int(d.tint)
	var side := int(d.side)
	var mix: Array[String] = ["pine", "tree", "pine", "birch"]
	if bi == B_MOUNT:
		mix = ["pine", "pine", "pine", "tree"]
	elif bi == B_MEADOW:
		mix = ["tree", "bush", "tree", "birch"]
	# Back to front: [lateral shift, depth shift, scale].
	var specs: Array[Vector3] = [Vector3(60, 90, 1.08), Vector3(-55, 45, 0.94), Vector3(10, 0, 1.0), Vector3(-15, -55, 0.82)]
	for i in specs.size():
		var sp := specs[i]
		if i == 3 and tint % 2 == 1:
			continue
		var dist := float(d.w) + sp.y - w
		if dist < -260.0 or dist > VIEW_DIST:
			continue
		var s := _scale_at(dist)
		var off := maxf(VERGE + 50.0, float(d.off) + sp.x)
		var x := b.x - off if side < 0 else b.y + off
		var p := _proj(x, dist)
		var sc := s * float(d.s) * sp.z
		if p.x < -200.0 * sc or p.x > vs.x + 200.0 * sc or p.y - 300.0 * sc > vs.y:
			continue
		var mk := mix[(tint + i) % mix.size()]
		var fc := _decor_fc(d, mk, i, winter)
		var fn: Callable = fc[1]
		if not fn.is_valid():
			continue
		fn_sh = fc[2]
		_shadow(p + Vector2(0, 2.0 * sc), fn_sh * sc, fn_sh * 0.28 * sc, 0.16)
		var scv := Vector2(-sc if (i + tint) % 2 == 0 else sc, sc)
		if not _imp_try(fn, p, 0.0, scv, fc[3]):
			_sticker(fn, p, 0.0, scv, clampf(3.4 * s, 0.0, 3.4))


## _decor_fn plus the impostor key, remembered on the decor entry until the theme, winter or night flips.
## slot: which tree of a grove (-1 for a single thing). Returns [token, fn, fn_sh, impostor key].
const FC_KEYS := ["_fc0", "_fc1", "_fc2", "_fc3"]


func _decor_fc(d: Dictionary, kind: String, slot: int, winter: bool) -> Array:
	var tok := theme_to * 4 + (2 if winter else 0) + (1 if night > 0.5 else 0)
	var ck: String = "_fc" if slot < 0 else FC_KEYS[slot]
	var c: Variant = d.get(ck)
	if c != null and int(c[0]) == tok:
		return c
	var fn := _decor_fn(kind, d, winter)
	var arr := [tok, fn, fn_sh, _imp_key(fn) if fn.is_valid() else ""]
	d[ck] = arr
	return arr


func _decor_fn(kind_in: String, d: Dictionary, winter: bool) -> Callable:
	var kind := kind_in
	var tint := int(d.tint)
	var ph := float(d.get("ph", 0.0))
	fn_sh = 30.0
	if winter:
		match kind:
			"flowers", "flowerbed", "mushroom":
				kind = "snowman" if tint == 0 else "drift"
			"umbrella":
				kind = "snowman" if tint % 2 == 0 else "drift"
			"butterfly", "hedgehog":
				kind = ""
	elif kind == "butterfly" and night > 0.5:
		kind = ""
	elif kind == "wheat" and _season() == "leaves" and tint % 2 == 0:
		kind = "pumpkin"
	match kind:
		"tree":
			fn_sh = 36.0
			return _d_tree.bind(tint)
		"birch":
			return _d_birch.bind(tint)
		"pine":
			fn_sh = 34.0
			return _d_pine.bind(winter)
		"bush":
			return _d_bush.bind(tint)
		"flowers":
			fn_sh = 20.0
			return _d_flowers.bind(tint)
		"flowerbed":
			fn_sh = 0.0
			return _d_flowerbed.bind(tint)
		"mushroom":
			fn_sh = 15.0
			return _d_mushroom
		"rock":
			fn_sh = 24.0
			return _d_rock.bind(winter)
		"house":
			fn_sh = 52.0
			return _d_house.bind(tint, winter)
		"snowman":
			fn_sh = 22.0
			return _d_snowman
		"butterfly":
			fn_sh = 10.0
			return _d_butterfly.bind(tint, float(d.w))
		"stump":
			fn_sh = 26.0
			return _d_stump.bind(winter)
		"hedgehog":
			fn_sh = 26.0
			return _d_hedgehog
		"bunny":
			fn_sh = 16.0
			return _d_bunny_npc.bind(tint, ph)
		"boulder":
			fn_sh = 46.0
			return _d_boulder.bind(winter)
		"waterfall":
			fn_sh = 0.0
			return _d_waterfall.bind(winter)
		"cabin":
			fn_sh = 54.0
			return _d_cabin.bind(tint, winter)
		"umbrella":
			fn_sh = 36.0
			return _d_umbrella.bind(tint)
		"reeds":
			fn_sh = 0.0
			return _d_reeds
		"boat":
			fn_sh = 0.0
			return _d_boat.bind(tint)
		"duck":
			fn_sh = 0.0
			return _d_duckling
		"buoy":
			fn_sh = 0.0
			return _d_buoy
		"lighthouse":
			fn_sh = 0.0
			return _d_lighthouse.bind(winter)
		"well":
			fn_sh = 36.0
			return _d_well.bind(winter)
		"windmill":
			fn_sh = 40.0
			return _d_windmill.bind(ph, winter)
		"barn":
			fn_sh = 66.0
			return _d_barn.bind(tint, winter)
		"silo":
			fn_sh = 26.0
			return _d_silo.bind(winter)
		"haystack":
			fn_sh = 38.0
			return _d_haystack.bind(winter)
		"haybale":
			fn_sh = 44.0
			return _d_haybale.bind(tint, winter)
		"hen":
			fn_sh = 16.0
			return _d_hen.bind(ph)
		"sunflowers":
			fn_sh = 40.0
			return _d_sunflowers.bind(tint)
		"wheat":
			fn_sh = 30.0
			return _d_wheat.bind(tint)
		"pumpkin":
			fn_sh = 26.0
			return _d_pumpkin.bind(tint)
		"scarecrow":
			fn_sh = 24.0
			return _d_scarecrow.bind(tint)
		"cow":
			fn_sh = 40.0
			return _d_cow.bind(ph)
		"sheep":
			fn_sh = 30.0
			return _d_sheep.bind(ph)
		"building":
			fn_sh = 74.0
			return _d_building.bind(tint, winter)
		"lamp":
			fn_sh = 10.0
			return _d_lamp.bind(tint)
		"bench":
			fn_sh = 32.0
			return _d_bench.bind(winter)
		"hydrant":
			fn_sh = 12.0
			return _d_hydrant
		"tree_pot":
			fn_sh = 18.0
			return _d_tree_pot.bind(tint)
		"marker":
			fn_sh = 6.0
			return _d_marker
		"pole":
			fn_sh = 8.0
			return _d_pole
		"drift":
			fn_sh = 0.0
			return _d_drift.bind(tint)
		"viaduct":
			fn_sh = 0.0
			return _d_viaduct.bind(winter)
		"bunting":
			fn_sh = 0.0
			return _d_bunting
	return Callable()


## Fences run along the road between two depths, so they are drawn in screen space (still with ink).
func _draw_fence(d: Dictionary, w: float, b: Vector2) -> void:
	_imp_flush()
	var kind := str(d.kind)
	var side := int(d.side)
	var x := b.x - float(d.off) if side < 0 else b.y + float(d.off)
	var da := maxf(float(d.w) - w, -240.0)
	var db := minf(float(d.wb) - w, VIEW_DIST)
	if db <= da:
		return
	var pa := _proj(x, da)
	var pb := _proj(x, db)
	if (pa.x < -40.0 and pb.x < -40.0) or (pa.x > vs.x + 40.0 and pb.x > vs.x + 40.0) or pb.y > vs.y + 10.0:
		return
	var winter := _season() == "snow"
	# On a bend the long rails are drawn in short pieces (cuts) so they follow the curved road.
	var cuts := _fence_cuts(da, db)
	var np := cuts.size() - 1
	var sa := 1.0
	var sb := 1.0
	var ia := 1.0
	var ib := 1.0
	if kind == "hedge":
		var green := _g(Color("#3f9a4a").lerp(_tc("verge"), 0.3))
		var hh := 34.0
		var top := _g(Color("#fbfdff")) if winter else green.lightened(0.18)
		for pass_i in 3:
			for q in np:
				pa = _proj(x, cuts[q])
				pb = _proj(x, cuts[q + 1])
				sa = _scale_at(cuts[q])
				sb = _scale_at(cuts[q + 1])
				ia = clampf(3.2 * sa, 0.5, 3.2)
				ib = clampf(3.2 * sb, 0.5, 3.2)
				if pass_i == 0:
					_fill(PackedVector2Array([pa + Vector2(0, ia), pa + Vector2(0, -hh * sa - ia), pb + Vector2(0, -hh * sb - ib), pb + Vector2(0, ib)]), ink_col)
				elif pass_i == 1:
					_fill(PackedVector2Array([pa, pa + Vector2(0, -hh * sa), pb + Vector2(0, -hh * sb), pb]), green)
				else:
					_fill(PackedVector2Array([pa + Vector2(0, -hh * sa), pb + Vector2(0, -hh * sb), pb + Vector2(0, -hh * sb * 0.72), pa + Vector2(0, -hh * sa * 0.72)]), top)
		return
	var col := Color("#b07a4a")
	var post := Color("#8a5a36")
	var hgt := 40.0
	var rails: Array[Vector2] = [Vector2(14, 20), Vector2(28, 34)]
	var step := 100.0
	var pw := 9.0
	var pointed := false
	match kind:
		"picket":
			var pal: Array[Color] = [Color("#fffaf0"), Color("#ffe0e6"), Color("#e2f1ff"), Color("#fff6b8")]
			col = pal[int(d.tint) % pal.size()]
			post = col
			hgt = 40.0
			rails = [Vector2(12, 17), Vector2(26, 31)]
			step = 30.0
			pw = 10.0
			pointed = true
		"guard":
			col = Color("#d7dde6")
			post = Color("#8f98a8")
			hgt = 28.0
			rails = [Vector2(16, 30)]
			step = 80.0
			pw = 6.0
		"bridge":
			col = Color("#c98a4b")
			post = Color("#9b6a43")
			hgt = 44.0
			rails = [Vector2(18, 22), Vector2(36, 44)]
			step = 40.0
			pw = 9.0
	var c := _g(col)
	var cp := _g(post)
	for pass_i in 2:
		for q in np:
			pa = _proj(x, cuts[q])
			pb = _proj(x, cuts[q + 1])
			sa = _scale_at(cuts[q])
			sb = _scale_at(cuts[q + 1])
			ia = clampf(3.2 * sa, 0.5, 3.2)
			ib = clampf(3.2 * sb, 0.5, 3.2)
			for r in rails:
				if pass_i == 0:
					_fill(PackedVector2Array([
						pa + Vector2(0, -r.y * sa - ia), pb + Vector2(0, -r.y * sb - ib), pb + Vector2(0, -r.x * sb + ib), pa + Vector2(0, -r.x * sa + ia),
					]), ink_col)
					continue
				_fill(PackedVector2Array([
					pa + Vector2(0, -r.y * sa), pb + Vector2(0, -r.y * sb), pb + Vector2(0, -r.x * sb), pa + Vector2(0, -r.x * sa),
				]), c)
				if kind == "guard":
					_fill(PackedVector2Array([
						pa + Vector2(0, -(r.x + 5.0) * sa), pb + Vector2(0, -(r.x + 5.0) * sb), pb + Vector2(0, -(r.x + 8.0) * sb), pa + Vector2(0, -(r.x + 8.0) * sa),
					]), _g(Color("#ff6a5a")))
	var m0 := ceili((w + da) / step)
	var m1 := floori((w + db) / step)
	for m in range(m1, m0 - 1, -1):
		var dd := float(m) * step - w
		var s := _scale_at(dd)
		if s < 0.07 or (s < 0.2 and kind == "picket" and m % 2 == 1):
			continue
		var p := _proj(x, dd)
		if p.x < -20.0 or p.x > vs.x + 20.0:
			continue
		var hw := pw * 0.5 * s
		var ph := hgt * s
		var i := clampf(3.2 * s, 0.5, 3.2)
		if pointed:
			_fill(PackedVector2Array([
				p + Vector2(-hw - i, i), p + Vector2(hw + i, i), p + Vector2(hw + i, -ph + hw), p + Vector2(0, -ph - hw * 0.8 - i * 1.4), p + Vector2(-hw - i, -ph + hw),
			]), ink_col)
			_fill(PackedVector2Array([
				p + Vector2(-hw, 0), p + Vector2(hw, 0), p + Vector2(hw, -ph + hw), p + Vector2(0, -ph - hw * 0.8), p + Vector2(-hw, -ph + hw),
			]), cp)
		else:
			draw_rect(Rect2(p.x - hw - i, p.y - ph - i, hw * 2.0 + i * 2.0, ph + i * 2.0), ink_col)
			draw_rect(Rect2(p.x - hw, p.y - ph, hw * 2.0, ph), cp)
		if winter:
			draw_rect(Rect2(p.x - hw, p.y - ph - 2.0 * s, hw * 2.0, 3.0 * s), _g(Color("#fbfdff")))


## Depths a fence from da to db is drawn in pieces at: just its ends on a straight road, more on a bend
## (evenly on screen, none behind the hero where the road is straight).
func _fence_cuts(da: float, db: float) -> PackedFloat32Array:
	var cuts := PackedFloat32Array([da])
	if absf(bend) > 0.5:
		var s0 := minf(_scale_at(da), 1.0)
		var s1 := _scale_at(db)
		var n := clampi(ceili((s0 - s1) / 0.07), 1, 6)
		if da < 0.0 and db > 0.0:
			cuts.append(0.0)
		for i in range(1, n):
			var s := lerpf(s0, s1, float(i) / float(n))
			cuts.append(DEPTH * (1.0 / s - 1.0))
	cuts.append(db)
	return cuts


func _wires(x: float, dist: float, s: float) -> void:
	_imp_flush()
	var d2 := dist + RHYTHM * 2.0
	if d2 > VIEW_DIST:
		return
	var s2 := _scale_at(d2)
	var col := _g(Color("#4a4058"))
	for cx in [-22.0, 22.0]:
		var a := _proj(x, dist) + Vector2(float(cx) * s, -163.0 * s)
		var z := _proj(x, d2) + Vector2(float(cx) * s2, -163.0 * s2)
		var ctl := (a + z) * 0.5 + Vector2(0, 26.0 * (s + s2))
		var pts := PackedVector2Array()
		for j in 7:
			var t := float(j) / 6.0
			pts.append(a * (1.0 - t) * (1.0 - t) + ctl * 2.0 * (1.0 - t) * t + z * t * t)
		draw_polyline(pts, col, maxf(1.0, 1.8 * s))


# --- New roadside stickers (origin = the point on the ground) ---------------

func _d_birch(tint: int) -> void:
	_rrect(Rect2(-6, -62, 12, 64), 5.0, Color("#f4f1ea"))
	_c(Vector2(0, -88), 28.0, _leaf(1))
	_c(Vector2(-17, -72), 18.0, _leaf(2))
	_c(Vector2(17, -74), 17.0, _leaf(0))
	_c(Vector2(3, -110), 18.0, _leaf(2 if tint % 2 == 0 else 3))
	if ink:
		return
	for y: float in [-52.0, -38.0, -24.0, -12.0]:
		draw_line(Vector2(-6, y), Vector2(-1, y + 2.0), _g(Color("#3b3548")), 2.5)
	_dot(Vector2(-10, -102), 7.0, Color(1, 1, 1, 0.28))
	if _season() == "snow":
		_snowtop(Vector2(3, -110), 18.0)
		_snowtop(Vector2(0, -88), 28.0)


func _d_flowerbed(tint: int) -> void:
	_ell(Vector2(0, -6), 44.0, 12.0, Color("#4fb05a"))
	_ell(Vector2(-14, -10), 20.0, 9.0, Color("#5cc067"))
	_ell(Vector2(16, -9), 18.0, 8.0, Color("#5cc067"))
	if ink:
		return
	var cols: Array[Color] = [Color("#ff6b9a"), Color("#ffe14a"), Color("#c084fc"), Color("#ffffff"), Color("#ff8a5b")]
	for i in 11:
		var a := float(i) * 2.4
		var q := Vector2(cos(a) * (6.0 + float(i) * 3.2), -12.0 + sin(a) * (2.0 + float(i) * 0.6))
		_dot(q, 4.8, _g(cols[(tint + i) % cols.size()]))
		_dot(q, 1.8, _g(Color("#ffd23f")))


func _d_stump(winter: bool) -> void:
	_poly(PackedVector2Array([Vector2(-26, 2), Vector2(-16, -8), Vector2(16, -8), Vector2(26, 2)]), Color("#8a5a36"))
	_rrect(Rect2(-18, -28, 36, 30), 6.0, Color("#9b6a43"))
	_ell(Vector2(0, -28), 18.0, 7.0, Color("#e9be8a"))
	_rrect(Rect2(10, -14, 9, 12), 4.0, Color("#fff4e6"))
	_ell(Vector2(14.5, -15), 9.0, 6.0, Color("#ff4d5a"))
	if ink:
		return
	_oval(Vector2(0, -28), 11.0, 4.2, _g(Color("#d4a370")))
	_oval(Vector2(0, -28), 4.5, 1.8, _g(Color("#b9834f")))
	draw_line(Vector2(-9, -20), Vector2(-9, -4), _g(Color("#7f5434")), 2.0)
	draw_line(Vector2(3, -18), Vector2(3, -6), _g(Color("#7f5434")), 2.0)
	_dot(Vector2(12, -17), 1.8, _g(Color.WHITE))
	if winter:
		_oval(Vector2(0, -30), 17.0, 6.5, _g(Color("#fbfdff")))


func _d_hedgehog() -> void:
	var sp := PackedVector2Array()
	for i in 13:
		var a := PI + float(i) / 12.0 * PI
		var r := 27.0 if i % 2 == 0 else 20.0
		sp.append(Vector2(-4.0 + cos(a) * r * 1.15, -4.0 + sin(a) * r))
	_poly(sp, Color("#7a5236"))
	_ell(Vector2(-2, -9), 22.0, 10.0, Color("#9b6c47"))
	_ell(Vector2(18, -9), 11.0, 8.0, Color("#f2cf9e"))
	_c(Vector2(29, -10), 3.4, EYE)
	_c(Vector2(-12, -1), 4.0, Color("#5a3d2a"))
	_c(Vector2(10, -1), 4.0, Color("#5a3d2a"))
	if ink:
		return
	_dot(Vector2(19, -12), 2.4, EYE)
	_dot(Vector2(18.3, -12.8), 0.9, Color.WHITE)
	_dot(Vector2(15, -6), 2.6, Color(1, 0.5, 0.55, 0.5))
	if _season() == "leaves":
		_leaf_shape(Vector2(-8, -26), 7.0, 0.6, _g(Color("#e0561f")))
	else:
		_dot(Vector2(-8, -27), 5.0, _g(Color("#ff4d5a")))


func _d_bunny_npc(tint: int, ph: float) -> void:
	var hop := -absf(sin(clock * 3.0 + ph)) * 8.0
	var col := Color("#fffaf3") if tint % 2 == 0 else Color("#d8b48c")
	_c(Vector2(-13, -10 + hop), 5.0, col)
	_ell(Vector2(0, -13 + hop), 14.0, 12.0, col)
	_cap(Vector2(-5, -34 + hop), Vector2(-9, -54 + hop), 4.5, col)
	_cap(Vector2(5, -34 + hop), Vector2(9, -53 + hop), 4.5, col)
	_c(Vector2(0, -31 + hop), 11.0, col)
	if ink:
		return
	draw_line(Vector2(-6, -38 + hop), Vector2(-8, -50 + hop), Color(1, 0.6, 0.7, 0.8), 3.0)
	draw_line(Vector2(5, -38 + hop), Vector2(8, -49 + hop), Color(1, 0.6, 0.7, 0.8), 3.0)
	_dot(Vector2(-4, -33 + hop), 1.9, EYE)
	_dot(Vector2(4, -33 + hop), 1.9, EYE)
	_dot(Vector2(0, -29 + hop), 1.8, Color("#ff8fab"))
	_dot(Vector2(-7, -28 + hop), 2.4, Color(1, 0.5, 0.6, 0.4))
	_dot(Vector2(7, -28 + hop), 2.4, Color(1, 0.5, 0.6, 0.4))


func _d_boulder(winter: bool) -> void:
	_c(Vector2(-16, -28), 28.0, Color("#97a3b6"))
	_c(Vector2(18, -22), 22.0, Color("#adb8c8"))
	_c(Vector2(0, -46), 18.0, Color("#a3aec0"))
	_rrect(Rect2(-46, -20, 88, 22), 10.0, Color("#97a3b6"))
	if ink:
		return
	_dot(Vector2(-24, -40), 7.0, Color(1, 1, 1, 0.35))
	_dot(Vector2(12, -30), 4.0, Color(1, 1, 1, 0.3))
	if winter:
		_snowtop(Vector2(-16, -28), 28.0)
		_snowtop(Vector2(0, -46), 18.0)
		_snowtop(Vector2(18, -22), 22.0)
	else:
		_oval(Vector2(-20, -4), 18.0, 5.0, _g(_grass()))


func _d_waterfall(winter: bool) -> void:
	_poly(PackedVector2Array([
		Vector2(-120, 0), Vector2(-108, -130), Vector2(-74, -196), Vector2(-24, -222),
		Vector2(30, -218), Vector2(82, -184), Vector2(112, -120), Vector2(124, 0),
	]), Color("#98a1b4"))
	var wat := Color("#dff3ff") if winter else Color("#7fd3ff")
	_poly(PackedVector2Array([Vector2(-24, -214), Vector2(20, -214), Vector2(30, -12), Vector2(-34, -12)]), wat)
	_ell(Vector2(-2, -8), 66.0, 14.0, Color("#bfe6fa") if winter else Color("#5cc0f2"))
	if ink:
		return
	_fill(PackedVector2Array([Vector2(-108, -130), Vector2(-74, -196), Vector2(-26, -220), Vector2(-40, -120), Vector2(-74, -40)]), _g(Color("#b0b8c8")))
	_fill(PackedVector2Array([Vector2(82, -184), Vector2(112, -120), Vector2(120, -20), Vector2(70, -60)]), _g(Color("#8892a6")))
	for q: Vector2 in [Vector2(-74, -192), Vector2(62, -188), Vector2(86, -160)]:
		_fill(PackedVector2Array([q + Vector2(-13, 6), q + Vector2(13, 6), q + Vector2(0, -28)]), _g(Color("#2f8f5b")))
	if winter:
		_fill(PackedVector2Array([
			Vector2(-76, -194), Vector2(-24, -224), Vector2(30, -220), Vector2(84, -184),
			Vector2(60, -180), Vector2(20, -204), Vector2(-20, -208), Vector2(-60, -184),
		]), _g(Color("#fbfdff")))
		for i in 5:
			var x := -20.0 + float(i) * 9.0
			_fill(PackedVector2Array([Vector2(x - 4, -200), Vector2(x + 4, -200), Vector2(x, -170 + float(i % 2) * 14.0)]), _g(Color("#ffffff")))
		return
	for i in 6:
		var x2 := -18.0 + float(i) * 8.0
		var y := fmod(clock * 160.0 + float(i) * 37.0, 186.0)
		draw_line(Vector2(x2 + y * 0.04, -210.0 + y), Vector2(x2 + y * 0.04 + 1.0, -186.0 + y), Color(1, 1, 1, 0.75), 3.0)
	for i in 5:
		var t := fmod(clock * 1.4 + float(i) * 0.2, 1.0)
		_dot(Vector2(-30.0 + float(i) * 14.0, -10.0 - t * 10.0), 6.0 + t * 6.0, Color(1, 1, 1, 0.75 * (1.0 - t)))


func _d_cabin(tint: int, winter: bool) -> void:
	_rect(Rect2(16, -106, 12, 32), Color("#8b6a5a"))
	_rect(Rect2(-42, -56, 84, 56), Color("#b97a4a"))
	_poly(PackedVector2Array([Vector2(-54, -50), Vector2(54, -50), Vector2(0, -98)]), Color("#7c4a3a"))
	if not ink:
		for y: float in [-46.0, -34.0, -22.0, -10.0]:
			draw_line(Vector2(-42, y), Vector2(42, y), _g(Color("#9c6238")), 2.0)
	_rrect(Rect2(-9, -32, 18, 32), 5.0, Color("#6e4630"))
	_win(Rect2(-34, -44, 17, 15), 3.0, tint * 7 + 1)
	_win(Rect2(17, -44, 17, 15), 3.0, tint * 7 + 2)
	if ink:
		return
	if winter:
		_fill(PackedVector2Array([Vector2(-40, -58), Vector2(40, -58), Vector2(0, -95)]), _g(Color("#fbfdff")))
	for i in 3:
		var t := fmod(clock * 0.45 + float(i) / 3.0, 1.0)
		_dot(Vector2(22.0 + t * 16.0, -112.0 - t * 54.0), 5.0 + t * 9.0, Color(1, 1, 1, 0.55 * (1.0 - t)))


func _d_umbrella(tint: int) -> void:
	var cols: Array[Color] = [Color("#ff5d6c"), Color("#3d8bff"), Color("#ffb21f"), Color("#3cb44a"), Color("#c084fc")]
	var c := cols[tint % cols.size()]
	_poly(PackedVector2Array([Vector2(-46, 0), Vector2(8, 0), Vector2(26, -14), Vector2(-28, -14)]), Color("#fff4d6"))
	_line(Vector2(0, -2), Vector2(0, -88), Color("#f4f1ea"), 4.0)
	var dome := PackedVector2Array()
	for i in 13:
		var a := PI + float(i) / 12.0 * PI
		dome.append(Vector2(cos(a) * 54.0, -84.0 + sin(a) * 32.0))
	_poly(dome, c)
	_c(Vector2(0, -118), 4.5, Color.WHITE)
	if ink:
		return
	_fill(PackedVector2Array([Vector2(-30, 0), Vector2(-20, 0), Vector2(-2, -14), Vector2(-12, -14)]), _g(c))
	_fill(PackedVector2Array([Vector2(-10, 0), Vector2(0, 0), Vector2(18, -14), Vector2(8, -14)]), _g(c))
	for i in 3:
		var a0 := PI + float(i * 2 + 1) / 6.0 * PI
		var wedge := PackedVector2Array([Vector2(0, -84)])
		for j in 4:
			var a := a0 + float(j) / 3.0 * PI / 6.0
			wedge.append(Vector2(cos(a) * 54.0, -84.0 + sin(a) * 32.0))
		_fill(wedge, _g(Color("#fffaf0")))


func _d_reeds() -> void:
	var g := _grass().darkened(0.1)
	var brown := Color("#8a5a36")
	_poly(PackedVector2Array([Vector2(-22, 0), Vector2(-30, -30), Vector2(-12, 0)]), g)
	_poly(PackedVector2Array([Vector2(12, 0), Vector2(30, -34), Vector2(22, 0)]), g)
	for i in 5:
		var x := -16.0 + float(i) * 8.0
		var top := -46.0 - float((i * 13) % 22)
		var sway := sin(clock * 1.6 + float(i)) * 3.0
		_line(Vector2(x, 0), Vector2(x + sway, top), g, 3.0)
		if i % 2 == 1:
			_cap(Vector2(x + sway, top + 3.0), Vector2(x + sway, top + 17.0), 4.0, brown)


func _d_boat(tint: int) -> void:
	var cols: Array[Color] = [Color("#ff5d6c"), Color("#3d8bff"), Color("#ffb21f"), Color("#3cb44a"), Color("#8e6bd8")]
	var c := cols[tint % cols.size()]
	if not ink and _season() != "snow":
		_oval(Vector2(0, 2), 58.0, 7.0, Color(1, 1, 1, 0.35))
	_line(Vector2(0, -14), Vector2(0, -100), Color("#9b6a43"), 4.0)
	_poly(PackedVector2Array([Vector2(5, -96), Vector2(5, -22), Vector2(48, -24)]), Color("#fffaf0"))
	_poly(PackedVector2Array([Vector2(-5, -82), Vector2(-5, -22), Vector2(-32, -22)]), c.lightened(0.45))
	_poly(PackedVector2Array([Vector2(0, -100), Vector2(0, -112), Vector2(16, -106)]), Color("#ff4d5a"))
	_poly(PackedVector2Array([Vector2(-50, -18), Vector2(50, -18), Vector2(36, 2), Vector2(-36, 2)]), c)
	if ink:
		return
	draw_line(Vector2(-46, -12), Vector2(46, -12), _g(Color("#fffaf0")), 3.0)
	for px: float in [-18.0, 0.0, 18.0]:
		_dot(Vector2(px, -5), 3.0, _g(Color("#fffaf0")))


func _d_duckling() -> void:
	if not ink and _season() != "snow":
		_oval(Vector2(0, 0), 28.0, 5.0, Color(1, 1, 1, 0.35))
	_poly(PackedVector2Array([Vector2(-14, -14), Vector2(-26, -24), Vector2(-20, -6)]), Color("#ffd23f"))
	_ell(Vector2(0, -10), 18.0, 11.0, Color("#ffe14a"))
	_c(Vector2(12, -26), 10.0, Color("#ffe14a"))
	_poly(PackedVector2Array([Vector2(19, -28), Vector2(31, -25), Vector2(19, -21)]), Color("#ff9f1c"))
	if ink:
		return
	_dot(Vector2(14, -29), 2.3, EYE)
	_dot(Vector2(13.3, -29.8), 0.9, Color.WHITE)
	_oval(Vector2(-3, -11), 9.0, 5.0, _g(Color("#ffd23f")))
	_dot(Vector2(9, -23), 2.6, Color(1, 0.5, 0.5, 0.4))


func _d_buoy() -> void:
	if not ink and _season() != "snow":
		_oval(Vector2(0, 0), 22.0, 4.0, Color(1, 1, 1, 0.35))
	_line(Vector2(0, -30), Vector2(0, -50), Color("#5b5f73"), 3.0)
	_ell(Vector2(0, -16), 15.0, 17.0, Color("#ff4d5a"))
	_rect(Rect2(-15, -20, 30, 8), Color("#fffaf0"))
	_c(Vector2(0, -52), 4.5, Color("#ffd23f"))
	if ink:
		return
	if night > 0.1:
		var on := 0.5 + 0.5 * sin(clock * 4.0)
		_dot(Vector2(0, -52), 4.5, Color("#fff2a0"))
		_dot(Vector2(0, -52), 16.0, Color(1, 0.85, 0.4, 0.4 * night * on))


func _d_lighthouse(winter: bool) -> void:
	_ell(Vector2(0, -6), 74.0, 18.0, Color("#98a1b4"))
	_poly(PackedVector2Array([Vector2(-28, -14), Vector2(28, -14), Vector2(18, -224), Vector2(-18, -224)]), Color("#fffaf0"))
	if not ink:
		for band in 3:
			var y0 := -50.0 - float(band) * 62.0
			var y1 := y0 - 30.0
			var h0 := 28.0 - 10.0 * (-14.0 - y0) / 210.0
			var h1 := 28.0 - 10.0 * (-14.0 - y1) / 210.0
			_fill(PackedVector2Array([Vector2(-h0, y0), Vector2(h0, y0), Vector2(h1, y1), Vector2(-h1, y1)]), _g(Color("#ff4d5a")))
		_fill(_rrect_pts(Rect2(-8, -40, 16, 26), 6.0), _g(Color("#6e4630")))
	_rect(Rect2(-28, -232, 56, 9), Color("#5b5f73"))
	_win(Rect2(-14, -258, 28, 27), 4.0, -1)
	_poly(PackedVector2Array([Vector2(-22, -257), Vector2(22, -257), Vector2(0, -284)]), Color("#ff4d5a"))
	_c(Vector2(0, -286), 4.0, Color("#5b5f73"))
	if ink:
		return
	if winter:
		_oval(Vector2(-10, -14), 50.0, 8.0, _g(Color("#fbfdff")))
	if night > 0.05:
		var o := Vector2(0, -245)
		var ang := clock * 1.3
		var dir := Vector2(cos(ang), sin(ang) * 0.12)
		var tipc := o + dir * 640.0
		var beam := Color(1, 0.95, 0.6, 0.45 * night)
		var clear := Color(1, 0.95, 0.6, 0.0)
		draw_polygon(PackedVector2Array([o, tipc + Vector2(0, -60), tipc + Vector2(0, 60)]), PackedColorArray([beam, clear, clear]))
		_dot(o, 34.0, Color(1, 0.9, 0.5, 0.3 * night))


func _d_well(winter: bool) -> void:
	_line(Vector2(-26, -20), Vector2(-26, -74), Color("#8a5a36"), 5.0)
	_line(Vector2(26, -20), Vector2(26, -74), Color("#8a5a36"), 5.0)
	_poly(PackedVector2Array([Vector2(-40, -68), Vector2(40, -68), Vector2(0, -100)]), Color("#d9543f"))
	_line(Vector2(0, -70), Vector2(0, -48), Color("#c9a77a"), 2.0)
	_rrect(Rect2(-7, -50, 14, 12), 3.0, Color("#4a90e2"))
	_rrect(Rect2(-32, -32, 64, 32), 7.0, Color("#b4bcc8"))
	_ell(Vector2(0, -32), 32.0, 7.0, Color("#9aa4b4"))
	if ink:
		return
	var mortar := _g(Color("#98a2b2"))
	draw_line(Vector2(-30, -16), Vector2(30, -16), mortar, 2.0)
	for sx: float in [-16.0, 0.0, 16.0]:
		draw_line(Vector2(sx, -24), Vector2(sx, -16), mortar, 2.0)
		draw_line(Vector2(sx + 8.0, -16), Vector2(sx + 8.0, -4), mortar, 2.0)
	_oval(Vector2(0, -32), 24.0, 4.0, _g(Color("#4a6fa8")))
	if winter:
		_fill(PackedVector2Array([Vector2(-30, -74), Vector2(30, -74), Vector2(0, -97)]), _g(Color("#fbfdff")))


func _d_windmill(ph: float, winter: bool) -> void:
	_poly(PackedVector2Array([Vector2(-32, 0), Vector2(32, 0), Vector2(19, -150), Vector2(-19, -150)]), Color("#fff1d6"))
	_poly(PackedVector2Array([Vector2(-26, -146), Vector2(26, -146), Vector2(0, -184)]), Color("#d9543f"))
	_rrect(Rect2(-11, -36, 22, 36), 9.0, Color("#b67a4f"))
	_win(Rect2(-9, -104, 18, 18), 4.0, 11)
	var c := Vector2(0, -152)
	var rot := clock * 1.1 + ph
	for i in 4:
		var a := rot + float(i) * PI * 0.5
		var dir := Vector2(cos(a), sin(a))
		var perp := dir.orthogonal()
		_poly(PackedVector2Array([c + dir * 16.0, c + dir * 100.0, c + dir * 100.0 + perp * 22.0, c + dir * 16.0 + perp * 14.0]), Color("#fffaf0"))
		_line(c, c + dir * 102.0, Color("#9b6a43"), 4.0)
	_c(c, 8.0, Color("#9b6a43"))
	if ink:
		return
	if winter:
		_fill(PackedVector2Array([Vector2(-16, -160), Vector2(16, -160), Vector2(0, -182)]), _g(Color("#fbfdff")))


func _d_barn(tint: int, winter: bool) -> void:
	_poly(PackedVector2Array([
		Vector2(-60, 0), Vector2(60, 0), Vector2(60, -70), Vector2(40, -104), Vector2(0, -120), Vector2(-40, -104), Vector2(-60, -70),
	]), Color("#d9443a"))
	_poly(PackedVector2Array([
		Vector2(-68, -66), Vector2(-44, -108), Vector2(0, -128), Vector2(44, -108), Vector2(68, -66),
		Vector2(58, -64), Vector2(38, -98), Vector2(0, -114), Vector2(-38, -98), Vector2(-58, -64),
	]), Color("#6d3b3a"))
	_rect(Rect2(-24, -58, 48, 58), Color("#fff4e6"))
	_rect(Rect2(-19, -53, 38, 53), Color("#c63a32"))
	_win(Rect2(-11, -96, 22, 18), 3.0, tint * 5 + 4)
	if ink:
		return
	var trim := _g(Color("#fff4e6"))
	draw_line(Vector2(-19, -53), Vector2(19, 0), trim, 4.0)
	draw_line(Vector2(19, -53), Vector2(-19, 0), trim, 4.0)
	for px: float in [-46.0, -34.0, 34.0, 46.0]:
		draw_line(Vector2(px, -60), Vector2(px, -4), _g(Color("#c23a30")), 2.0)
	if winter:
		_fill(PackedVector2Array([Vector2(-42, -106), Vector2(0, -126), Vector2(42, -106), Vector2(0, -116)]), _g(Color("#fbfdff")))


func _d_silo(winter: bool) -> void:
	_c(Vector2(0, -130), 22.0, Color("#8fa0b8"))
	_rect(Rect2(-22, -130, 44, 130), Color("#d3d9e2"))
	if ink:
		return
	for i in 5:
		var y := -20.0 - float(i) * 24.0
		draw_line(Vector2(-22, y), Vector2(22, y), _g(Color("#b4bcc8")), 2.0)
	draw_line(Vector2(12, -4), Vector2(12, -126), _g(Color("#8f98a8")), 2.0)
	draw_rect(Rect2(-16, -128, 6, 124), Color(1, 1, 1, 0.3))
	if winter:
		_snowtop(Vector2(0, -130), 22.0)


func _d_haystack(winter: bool) -> void:
	var dome := PackedVector2Array()
	for i in 13:
		var a := PI + float(i) / 12.0 * PI
		dome.append(Vector2(cos(a) * 36.0, sin(a) * 58.0))
	_poly(dome, Color("#f2c14e"))
	_line(Vector2(0, -54), Vector2(0, -70), Color("#9b6a43"), 3.0)
	if ink:
		return
	var straw := _g(Color("#d9a43a"))
	for sx: float in [-22.0, -8.0, 8.0, 22.0]:
		draw_line(Vector2(sx, -4), Vector2(sx * 0.6, -36.0 + absf(sx) * 0.5), straw, 2.0)
	if winter:
		_oval(Vector2(0, -42), 22.0, 13.0, _g(Color("#fbfdff")))


func _d_haybale(tint: int, winter: bool) -> void:
	var n := 1 + tint % 2
	for i in n:
		var cx := (-20.0 + 40.0 * float(i)) if n > 1 else 0.0
		_rrect(Rect2(cx - 28, -52, 46, 52), 14.0, Color("#e2b046"))
		_c(Vector2(cx + 14, -26), 26.0, Color("#f2cc62"))
	if ink:
		return
	for i in n:
		var cx := (-20.0 + 40.0 * float(i)) if n > 1 else 0.0
		var spiral := _g(Color("#d29f36"))
		draw_arc(Vector2(cx + 14, -26), 7.0, 0.0, TAU, 12, spiral, 2.5)
		draw_arc(Vector2(cx + 14, -26), 15.0, 0.6, TAU - 0.4, 14, spiral, 2.5)
		if winter:
			_oval(Vector2(cx - 2, -50), 26.0, 6.0, _g(Color("#fbfdff")))


func _d_hen(ph: float) -> void:
	var peck := maxf(0.0, sin(clock * 3.0 + ph)) * 7.0
	_line(Vector2(-3, -6), Vector2(-3, 0), Color("#ff9f1c"), 2.5)
	_line(Vector2(4, -6), Vector2(4, 0), Color("#ff9f1c"), 2.5)
	_poly(PackedVector2Array([Vector2(-10, -20), Vector2(-24, -36), Vector2(-20, -12)]), Color("#fffaf3"))
	_ell(Vector2(0, -15), 16.0, 11.0, Color("#fffaf3"))
	var hp := Vector2(13, -29 + peck)
	_c(hp + Vector2(0, -9), 4.5, Color("#ff4d5a"))
	_c(hp, 8.0, Color("#fffaf3"))
	_poly(PackedVector2Array([hp + Vector2(6, -2), hp + Vector2(14, 1), hp + Vector2(6, 3)]), Color("#ff9f1c"))
	if ink:
		return
	_dot(hp + Vector2(2, -2), 1.8, EYE)
	_dot(hp + Vector2(5, 5), 2.4, _g(Color("#ff4d5a")))
	_oval(Vector2(-3, -14), 8.0, 5.0, _g(Color("#efe6da")))


func _d_sunflowers(tint: int) -> void:
	var se := _season()
	var stem := Color("#9a8a6a") if se == "snow" else Color("#4f9a3c")
	for i in 3:
		var x := -34.0 + 34.0 * float(i)
		var top := -92.0 - float((tint + i * 2) % 3) * 12.0
		var hc := Vector2(x + sin(clock * 1.2 + float(i + tint)) * 2.0, top)
		_line(Vector2(x, 0), hc, stem, 4.0)
		_ell(Vector2(x - 9, top + 50), 10.0, 4.5, stem)
		_ell(Vector2(x + 9, top + 34), 10.0, 4.5, stem)
		if se == "snow":
			_c(hc, 9.0, Color("#7a5a3a"))
		else:
			var petal := Color("#ffd23f")
			if se == "leaves":
				petal = Color("#f0a030")
			elif se == "petals":
				petal = Color("#ffe57a")
			for j in 9:
				var a := float(j) * TAU / 9.0 + float(i)
				_c(hc + Vector2(cos(a), sin(a)) * 14.0, 8.0, petal)
			_c(hc, 11.0, Color("#8a5a2b"))
	if ink:
		return
	for i in 3:
		var x := -34.0 + 34.0 * float(i)
		var top := -92.0 - float((tint + i * 2) % 3) * 12.0
		var hc := Vector2(x + sin(clock * 1.2 + float(i + tint)) * 2.0, top)
		if se == "snow":
			_snowtop(hc, 9.0)
		else:
			_dot(hc + Vector2(-4, -2), 1.8, EYE)
			_dot(hc + Vector2(4, -2), 1.8, EYE)
			draw_arc(hc + Vector2(0, 1), 4.0, 0.4, PI - 0.4, 8, EYE, 1.8)


func _d_wheat(tint: int) -> void:
	var se := _season()
	var col := Color("#f2c94c")
	match se:
		"leaves":
			col = Color("#d9a443")
		"petals":
			col = Color("#9ed36a")
		"snow":
			col = Color("#e8dcc0")
	for i in 7:
		var x := -30.0 + float(i) * 10.0
		var hgt := 38.0 + float((i * 7 + tint) % 4) * 7.0
		var sway := sin(clock * 2.0 + float(i) * 0.7) * 3.0
		_line(Vector2(x, 0), Vector2(x + sway, -hgt), col.darkened(0.12), 3.5)
		_ell(Vector2(x + sway, -hgt - 7.0), 5.0, 10.0, col)
	if ink:
		return
	if se == "snow":
		for i in 7:
			var x := -30.0 + float(i) * 10.0
			var hgt := 38.0 + float((i * 7 + tint) % 4) * 7.0
			_dot(Vector2(x + sin(clock * 2.0 + float(i) * 0.7) * 3.0, -hgt - 11.0), 3.0, _g(Color.WHITE))


func _d_pumpkin(tint: int) -> void:
	_ell(Vector2(-12, -14), 12.0, 14.0, Color("#f08a24"))
	_ell(Vector2(12, -14), 12.0, 14.0, Color("#f08a24"))
	_ell(Vector2(0, -15), 13.0, 15.0, Color("#ff9f3a"))
	_line(Vector2(0, -28), Vector2(3, -36), Color("#5a8a3a"), 4.0)
	if tint % 4 == 0:
		_ell(Vector2(30, -9), 9.0, 9.0, Color("#ff9f3a"))
	if ink:
		return
	_dot(Vector2(-5, -17), 2.0, EYE)
	_dot(Vector2(5, -17), 2.0, EYE)
	draw_arc(Vector2(0, -13), 4.5, 0.4, PI - 0.4, 8, EYE, 2.0)
	_dot(Vector2(-9, -11), 2.6, Color(1, 0.4, 0.4, 0.4))
	_dot(Vector2(9, -11), 2.6, Color(1, 0.4, 0.4, 0.4))


func _d_scarecrow(tint: int) -> void:
	var shirt := Color("#e84a5f") if tint % 2 == 0 else Color("#4a90e2")
	_line(Vector2(0, 0), Vector2(0, -96), Color("#8a5a36"), 5.0)
	_line(Vector2(-40, -66), Vector2(40, -66), Color("#8a5a36"), 5.0)
	_poly(PackedVector2Array([Vector2(-34, -72), Vector2(34, -72), Vector2(22, -30), Vector2(-22, -30)]), shirt)
	_c(Vector2(0, -88), 14.0, Color("#f2d39b"))
	_ell(Vector2(0, -98), 26.0, 5.0, Color("#e0b24a"))
	_poly(PackedVector2Array([Vector2(-13, -100), Vector2(13, -100), Vector2(9, -118), Vector2(-9, -118)]), Color("#e0b24a"))
	_ell(Vector2(32, -74), 8.0, 6.0, Color("#3b3548"))
	_c(Vector2(38, -79), 4.5, Color("#3b3548"))
	if ink:
		return
	_dot(Vector2(-5, -89), 1.9, EYE)
	_dot(Vector2(5, -89), 1.9, EYE)
	draw_arc(Vector2(0, -86), 6.0, 0.4, PI - 0.4, 8, EYE, 2.0)
	_dot(Vector2(-8, -84), 2.5, Color(1, 0.45, 0.5, 0.45))
	_dot(Vector2(8, -84), 2.5, Color(1, 0.45, 0.5, 0.45))
	draw_rect(Rect2(6, -60, 10, 10), _g(Color("#ffd23f")))
	var straw := _g(Color("#e0b24a"))
	draw_line(Vector2(-34, -70), Vector2(-44, -60), straw, 3.0)
	draw_line(Vector2(-34, -66), Vector2(-46, -66), straw, 3.0)
	draw_line(Vector2(22, -32), Vector2(16, -22), straw, 3.0)
	_fill(PackedVector2Array([Vector2(42, -81), Vector2(49, -78), Vector2(42, -76)]), _g(Color("#ff9f1c")))
	_dot(Vector2(39, -80), 1.2, Color.WHITE)


func _d_cow(ph: float) -> void:
	var munch := maxf(0.0, sin(clock * 1.2 + ph)) * 8.0
	for lx: float in [-26.0, -14.0, 12.0, 22.0]:
		_rrect(Rect2(lx - 4.0, -22, 8, 22), 3.0, Color("#fffaf3"))
	_rrect(Rect2(-36, -48, 66, 32), 15.0, Color("#fffaf3"))
	_line(Vector2(-34, -40), Vector2(-42, -22), Color("#fffaf3"), 3.0)
	var hp := Vector2(36, -44 + munch)
	_ell(hp + Vector2(-12, -10), 6.0, 4.0, Color("#fffaf3"))
	_poly(PackedVector2Array([hp + Vector2(-6, -12), hp + Vector2(-4, -24), hp + Vector2(0, -12)]), Color("#f4e3c0"))
	_poly(PackedVector2Array([hp + Vector2(4, -12), hp + Vector2(8, -24), hp + Vector2(10, -12)]), Color("#f4e3c0"))
	_rrect(Rect2(hp.x - 12, hp.y - 14, 24, 26), 10.0, Color("#fffaf3"))
	_ell(hp + Vector2(2, 8), 13.0, 8.0, Color("#ffc2c7"))
	if ink:
		return
	var spot := _g(Color("#3b3548"))
	_oval(Vector2(-14, -36), 10.0, 7.0, spot)
	_oval(Vector2(10, -28), 7.0, 5.0, spot)
	_oval(Vector2(-27, -26), 5.0, 4.0, spot)
	_dot(Vector2(-42, -21), 3.5, spot)
	for lx: float in [-26.0, -14.0, 12.0, 22.0]:
		draw_rect(Rect2(lx - 4.0, -5, 8, 5), _g(Color("#7a6a7e")))
	_dot(hp + Vector2(-5, -3), 2.2, EYE)
	_dot(hp + Vector2(5, -3), 2.2, EYE)
	_dot(hp + Vector2(-3, 8), 1.6, _g(Color("#c9707a")))
	_dot(hp + Vector2(6, 8), 1.6, _g(Color("#c9707a")))


func _d_sheep(ph: float) -> void:
	var munch := maxf(0.0, sin(clock * 1.4 + ph)) * 6.0
	for lx: float in [-18.0, -8.0, 8.0, 16.0]:
		_line(Vector2(lx, -14), Vector2(lx, 0), Color("#4a4058"), 4.0)
	var wool := Color("#fbf8f2")
	for q: Vector3 in [Vector3(-18, -26, 13), Vector3(-4, -32, 15), Vector3(12, -28, 13), Vector3(0, -20, 14), Vector3(-14, -18, 11), Vector3(14, -18, 11)]:
		_c(Vector2(q.x, q.y), q.z, wool)
	var hp := Vector2(28, -28 + munch)
	_ell(hp + Vector2(-8, -6), 6.0, 3.5, Color("#4a4058"))
	_ell(hp, 9.0, 11.0, Color("#4a4058"))
	_c(hp + Vector2(-2, -10), 7.0, wool)
	if ink:
		return
	_dot(hp + Vector2(-3, -1), 2.0, Color.WHITE)
	_dot(hp + Vector2(4, -1), 2.0, Color.WHITE)
	_dot(hp + Vector2(-3, -0.5), 1.0, EYE)
	_dot(hp + Vector2(4, -0.5), 1.0, EYE)
	_dot(Vector2(-8, -36), 4.0, Color(1, 1, 1, 0.6))


func _d_building(tint: int, winter: bool) -> void:
	var walls: Array[Color] = [
		Color("#ff9aa2"), Color("#ffd166"), Color("#8fd3ff"), Color("#b5e48c"),
		Color("#c9a7ff"), Color("#ffb47a"), Color("#fff1d6"), Color("#9ee6d0"),
	]
	var roofs: Array[Color] = [Color("#e84a5f"), Color("#4a6fe2"), Color("#ff8a3d"), Color("#8e6bd8"), Color("#3cb4a0")]
	var floors := 1 + tint % 3
	var bw := 128.0 + float(tint % 2) * 30.0
	var top := -50.0 - float(floors) * 46.0
	var wall := walls[tint % walls.size()]
	var roof := roofs[posmod(tint * 3 + 1, roofs.size())]
	var x0 := -bw * 0.5
	var pitched := posmod(tint, 4) < 2
	_rect(Rect2(x0, top, bw, -top), wall)
	if pitched:
		_poly(PackedVector2Array([Vector2(x0 - 8, top + 2), Vector2(-x0 + 8, top + 2), Vector2(0, top - 44)]), roof)
	else:
		_rect(Rect2(x0 - 6, top - 12, bw + 12, 14), roof)
	_rrect(Rect2(-12, -40, 24, 40), 5.0, Color("#7a5236"))
	_win(Rect2(x0 + 12, -34, bw * 0.5 - 30, 24), 4.0, tint * 17 + 5)
	_win(Rect2(18, -34, bw * 0.5 - 30, 24), 4.0, tint * 17 + 6)
	_poly(PackedVector2Array([Vector2(x0 + 4, -48), Vector2(-x0 - 4, -48), Vector2(-x0, -38), Vector2(x0, -38)]), roof.lightened(0.15))
	var cw := (bw - 28.0) / 3.0
	for f in floors:
		var y := -50.0 - float(f + 1) * 46.0 + 12.0
		for j in 3:
			var wx := x0 + 14.0 + float(j) * cw + (cw - 22.0) * 0.5
			_win(Rect2(wx, y, 22.0, 26.0), 4.0, tint * 31 + f * 7 + j)
	if ink:
		return
	var n := 8
	var seg := (bw - 8.0) / float(n)
	for i in n:
		if i % 2 == 0:
			var sx := x0 + 4.0 + float(i) * seg
			_fill(PackedVector2Array([Vector2(sx, -48), Vector2(sx + seg, -48), Vector2(sx + seg, -38), Vector2(sx, -38)]), _g(Color("#fffaf0")))
	_dot(Vector2(6, -20), 2.0, _g(Color("#ffd23f")))
	if winter:
		if pitched:
			_fill(PackedVector2Array([Vector2(x0 * 0.55, top - 18), Vector2(-x0 * 0.55, top - 18), Vector2(0, top - 42)]), _g(Color("#fbfdff")))
		else:
			draw_rect(Rect2(x0 - 6, top - 16, bw + 12, 6), _g(Color("#fbfdff")))


func _d_lamp(style: int) -> void:
	var on := smoothstep(0.15, 0.5, night)
	var head := Vector2(34, -150)
	if not ink and on > 0.01:
		_oval(Vector2(34, 0), 96.0, 26.0, Color(1, 0.85, 0.45, 0.2 * on))
		_oval(Vector2(34, 0), 58.0, 15.0, Color(1, 0.9, 0.55, 0.22 * on))
	var pole := Color("#3f5a66") if style == 0 else Color("#8a5a36")
	_rrect(Rect2(-8, -16, 16, 16), 4.0, pole)
	_rect(Rect2(-3.5, -150, 7, 140), pole)
	_arc(Vector2(17, -150), 17.0, PI, TAU, pole, 5.0)
	_poly(PackedVector2Array([head + Vector2(-12, 4), head + Vector2(12, 4), head + Vector2(7, -6), head + Vector2(-7, -6)]), pole)
	_c(head + Vector2(0, 9), 7.0, Color("#fff4c0"))
	if ink:
		return
	if on > 0.01:
		_dot(head + Vector2(0, 9), 7.0, Color("#fff4b0").lerp(Color("#ffe27a"), 0.3))
		_dot(head + Vector2(0, 12), 46.0, Color(1, 0.88, 0.45, 0.16 * on))
		_dot(head + Vector2(0, 10), 24.0, Color(1, 0.92, 0.6, 0.3 * on))


func _d_bench(winter: bool) -> void:
	var wood := Color("#c98a4b")
	var iron := Color("#4a4058")
	_line(Vector2(-24, 0), Vector2(-24, -18), iron, 4.0)
	_line(Vector2(24, 0), Vector2(24, -18), iron, 4.0)
	_line(Vector2(-26, -18), Vector2(-26, -42), iron, 3.0)
	_line(Vector2(26, -18), Vector2(26, -42), iron, 3.0)
	_rrect(Rect2(-32, -42, 64, 8), 3.0, wood)
	_rrect(Rect2(-32, -23, 64, 7), 3.0, wood)
	if ink:
		return
	if winter:
		draw_rect(Rect2(-30, -26, 60, 3), _g(Color("#fbfdff")))
		draw_rect(Rect2(-30, -45, 60, 3), _g(Color("#fbfdff")))


func _d_hydrant() -> void:
	_rrect(Rect2(-10, -30, 20, 30), 5.0, Color("#ff4d5a"))
	_c(Vector2(0, -30), 10.0, Color("#ff4d5a"))
	_rect(Rect2(-15, -24, 30, 7), Color("#e23b3b"))
	_rect(Rect2(-12, -4, 24, 4), Color("#e23b3b"))
	if ink:
		return
	_dot(Vector2(0, -40), 3.0, _g(Color("#e23b3b")))
	_dot(Vector2(-4, -12), 1.6, EYE)
	_dot(Vector2(4, -12), 1.6, EYE)
	_dot(Vector2(-4, -33), 3.0, Color(1, 1, 1, 0.35))


func _d_tree_pot(tint: int) -> void:
	_rect(Rect2(-3.5, -62, 7, 50), Color("#9b6a43"))
	_c(Vector2(0, -72), 22.0, _leaf(1))
	_c(Vector2(-12, -60), 14.0, _leaf(0))
	_c(Vector2(12, -62), 14.0, _leaf(2 if tint % 2 == 0 else 3))
	_poly(PackedVector2Array([Vector2(-18, -18), Vector2(18, -18), Vector2(13, 0), Vector2(-13, 0)]), Color("#d9734a"))
	if ink:
		return
	_dot(Vector2(-7, -82), 5.0, Color(1, 1, 1, 0.3))
	if _season() == "snow":
		_snowtop(Vector2(0, -72), 22.0)


func _d_marker() -> void:
	_rrect(Rect2(-4, -38, 8, 38), 3.0, Color("#fffaf0"))
	_rect(Rect2(-4, -32, 8, 7), Color("#3b3548"))
	if ink:
		return
	draw_rect(Rect2(-3, -31, 6, 5), Color("#ff6a3d") if night < 0.2 else Color("#ffb03a"))
	if night > 0.2:
		_dot(Vector2(0, -28.5), 7.0, Color(1, 0.6, 0.2, 0.4 * night))


func _d_pole() -> void:
	_rect(Rect2(-4, -170, 8, 170), Color("#8a5a36"))
	_rect(Rect2(-26, -160, 52, 6), Color("#8a5a36"))
	_c(Vector2(-22, -163), 3.0, Color("#e9eef5"))
	_c(Vector2(22, -163), 3.0, Color("#e9eef5"))


func _d_drift(tint: int) -> void:
	_ell(Vector2(0, -8), 30.0, 12.0, Color("#fbfdff"))
	_ell(Vector2(14, -12), 16.0, 10.0, Color("#ffffff"))
	if ink:
		return
	_oval(Vector2(-6, -3), 22.0, 4.0, _g(Color("#dbe8f5")))
	_sparkle(Vector2(-8, -16), 4.5 * (0.5 + 0.5 * sin(clock * 3.0 + float(tint))), Color(1, 1, 1, 0.9))


func _arch_fill(cx: float, half: float, ytop: float, rise: float, col: Color) -> void:
	var pts := PackedVector2Array([Vector2(cx - half, ytop)])
	for j in 13:
		var a := PI - float(j) / 12.0 * PI
		pts.append(Vector2(cx + cos(a) * half, ytop + rise - sin(a) * (rise - 8.0)))
	pts.append(Vector2(cx + half, ytop))
	_poly(pts, col)


## A stone viaduct across the road (origin = road centre on the ground), with a little train on top.
func _d_viaduct(winter: bool) -> void:
	var stone := Color("#d6c2a6")
	var dark := Color("#b29c80")
	var deck := -420.0
	var piers: Array[float] = [470.0, 990.0, 1510.0, 2030.0, 2550.0, 3070.0]
	for sx: float in [-1.0, 1.0]:
		for px in piers:
			_rect(Rect2(px * sx - 50.0, deck + 40.0, 100.0, -deck - 40.0), stone)
	_arch_fill(0.0, 420.0, deck + 40.0, 120.0, stone)
	for sx: float in [-1.0, 1.0]:
		for i in piers.size() - 1:
			_arch_fill((piers[i] + piers[i + 1]) * 0.5 * sx, (piers[i + 1] - piers[i]) * 0.5 - 50.0, deck + 40.0, 100.0, stone)
	_rect(Rect2(-3400, deck - 6, 6800, 50), stone)
	_rect(Rect2(-3400, deck - 18, 6800, 12), dark)
	# The train: a happy engine and three wagons.
	var tx := fposmod(clock * 320.0, 7600.0) - 3800.0
	var cols: Array[Color] = [Color("#ff4d5a"), Color("#ffd23f"), Color("#3d8bff"), Color("#3cb44a")]
	for car in 4:
		var cx := tx - float(car) * 160.0
		if absf(cx) > 3300.0:
			continue
		var base := deck - 18.0
		_c(Vector2(cx - 42, base - 6), 13.0, TIRE)
		_c(Vector2(cx + 42, base - 6), 13.0, TIRE)
		if car == 0:
			_rect(Rect2(cx + 26, base - 112, 18, 30), Color("#3b3548"))
			_rrect(Rect2(cx - 68, base - 96, 64, 80), 10.0, cols[0])
			_rrect(Rect2(cx - 6, base - 66, 74, 50), 14.0, cols[0])
			_win(Rect2(cx - 58, base - 86, 42, 30), 6.0, -1)
		else:
			_rrect(Rect2(cx - 66, base - 72, 132, 56), 12.0, cols[car])
			_win(Rect2(cx - 52, base - 62, 40, 26), 6.0, -1)
			_win(Rect2(cx + 12, base - 62, 40, 26), 6.0, -1)
	if ink:
		return
	var mortar := _g(dark)
	var x := -3200.0
	while x < 3200.0:
		draw_line(Vector2(x, deck - 4), Vector2(x, deck + 42), mortar, 3.0)
		x += 160.0
	for px in piers:
		for sx: float in [-1.0, 1.0]:
			for j in 4:
				var y := deck + 120.0 + float(j) * 70.0
				draw_line(Vector2(px * sx - 50.0, y), Vector2(px * sx + 50.0, y), mortar, 3.0)
	if winter:
		draw_rect(Rect2(-3400, deck - 26, 6800, 9), _g(Color("#fbfdff")))
	if absf(tx) < 3300.0:
		_dot(Vector2(tx + 66, deck - 58), 4.0, _g(Color("#fff4b0")))
		_dot(Vector2(tx + 28, deck - 64), 4.0, EYE)
		_dot(Vector2(tx + 48, deck - 64), 4.0, EYE)
		draw_arc(Vector2(tx + 38, deck - 54), 8.0, 0.4, PI - 0.4, 8, EYE, 3.0)
		for i in 4:
			var t := fmod(clock * 1.2 + float(i) * 0.25, 1.0)
			_dot(Vector2(tx + 35.0 - t * 90.0, deck - 140.0 - t * 50.0), 10.0 + t * 16.0, Color(1, 1, 1, 0.7 * (1.0 - t)))


## Festive flags across the street (origin = road centre on the ground).
func _d_bunting() -> void:
	var hw := 480.0
	var top := -330.0
	var pole := Color("#f4f1ea")
	_line(Vector2(-hw, 0), Vector2(-hw, top - 10.0), pole, 9.0)
	_line(Vector2(hw, 0), Vector2(hw, top - 10.0), pole, 9.0)
	_c(Vector2(-hw, top - 14.0), 9.0, Color("#ff4d5a"))
	_c(Vector2(hw, top - 14.0), 9.0, Color("#ff4d5a"))
	var cols: Array[Color] = [
		Color("#ff4d5a"), Color("#ffd23f"), Color("#3d8bff"), Color("#3cb44a"), Color("#c084fc"), Color("#ff9f1c"),
	]
	var n := 17
	var pts := PackedVector2Array()
	for i in n + 1:
		var u := float(i) / float(n)
		pts.append(Vector2(lerpf(-hw, hw, u), top + 70.0 * (1.0 - pow(2.0 * u - 1.0, 2.0))))
	if ink:
		draw_polyline(pts, ink_col, 3.0 + ink_w * 2.0)
	else:
		draw_polyline(pts, _g(Color("#5b5f73")), 3.0)
	for i in n:
		var a := pts[i]
		var z := pts[i + 1]
		var m := (a + z) * 0.5 + Vector2(sin(clock * 3.0 + float(i)) * 3.0, 34.0)
		if ink:
			_fill(PackedVector2Array([a + Vector2(-ink_w, -ink_w), z + Vector2(ink_w, -ink_w), m + Vector2(0, ink_w * 1.8)]), ink_col)
		else:
			_fill(PackedVector2Array([a, z, m]), _g(cols[i % cols.size()]))
	if not ink and night > 0.1:
		for i in range(1, n):
			_dot(pts[i], 14.0, Color(1, 0.85, 0.45, 0.3 * night))
			_dot(pts[i], 5.0, Color(1, 0.95, 0.65, night))


# ---------------------------------------------------------------------------
# Impostors: far-away decor is tiny but costs as much to draw as near decor, so each kind is
# rendered once into a texture by a hidden copy of this script in a SubViewport, and far
# copies are drawn as two textured quads (colour, then a white silhouette tinted with the
# fog / night lift, so  out = tex * grade * (1 - fog) + haze).
# ---------------------------------------------------------------------------

# Rendered at half size, so things up to about that size on screen (most of a forest) use them too.
const IMP_SIZE := 384
const IMP_SC := 0.5
const IMP_ANCHOR := Vector2(192.0, 356.0)
const IMP_MAX := 0.55
const IMP_GAP := 16
const IMP_NEVER := ["_d_viaduct", "_d_bunting", "_d_lighthouse"]
const IMP_NIGHT := ["_d_house", "_d_cabin", "_d_building", "_d_barn", "_d_lamp", "_d_marker", "_d_buoy"]

var impostor_mode := false
var paint_white := false
var imp_job: Callable
var imp_vp: SubViewport
var imp_r: Node2D
var imp_cache: Dictionary = {}
var imp_q: Array = []
var imp_defer := false
var imp_pending: Dictionary = {}
var imp_queue: Array = []
var imp_busy := ""
var imp_wait := 0


## The road stars are the most-drawn sticker, so they are painted once into a texture (colour + white
## silhouette for the haze, like the decor impostors) and then blitted. Until it is ready they draw live.
const STAR_SHEET_SC := 2.0
const STAR_CELL := 256

var star_sheet := false
var star_vp: SubViewport
var star_tex: Array = []
var star_wait := 0


func _make_star_sheet() -> void:
	star_vp = SubViewport.new()
	star_vp.size = Vector2i(STAR_CELL * 2, STAR_CELL)
	star_vp.transparent_bg = true
	star_vp.disable_3d = true
	star_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	add_child(star_vp)
	var painter: Node2D = (load("res://scripts/game.gd") as GDScript).new()
	painter.impostor_mode = true
	painter.star_sheet = true
	star_vp.add_child(painter)
	star_wait = 3


## Runs in the hidden copy: the star in colour, then as a white silhouette next to it.
func _star_sheet_draw() -> void:
	var v := Vector2(STAR_SHEET_SC, STAR_SHEET_SC)
	var at := Vector2(STAR_CELL, STAR_CELL) * 0.5
	var fn := _d_star.bind(STAR_R, true)
	paint_white = false
	ink_col = INK
	_sticker(fn, at, 0.0, v, 4.2 * STAR_SHEET_SC)
	paint_white = true
	ink_col = Color.WHITE
	_sticker(fn, at + Vector2(STAR_CELL, 0.0), 0.0, v, 4.2 * STAR_SHEET_SC)
	paint_white = false
	ink_col = INK


func _star_step() -> void:
	if star_vp == null or not star_tex.is_empty():
		return
	star_wait -= 1
	if star_wait > 0:
		return
	var img := star_vp.get_texture().get_image()
	var c := STAR_CELL / 2
	if img == null or img.is_empty() or img.get_width() < STAR_CELL * 2 or img.get_pixel(c, c).a < 0.5:
		# Not rendered yet (or the window is minimised): ask again.
		star_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
		star_wait = 3
		return
	var col := img.get_region(Rect2i(0, 0, STAR_CELL, STAR_CELL))
	var sil := img.get_region(Rect2i(STAR_CELL, 0, STAR_CELL, STAR_CELL))
	col.generate_mipmaps()
	sil.generate_mipmaps()
	star_tex = [ImageTexture.create_from_image(col), ImageTexture.create_from_image(sil)]
	star_vp.queue_free()
	star_vp = null


func _star_blit(p: Vector2, rot: float, sc: float) -> void:
	var at := Vector2(STAR_CELL, STAR_CELL) * 0.5
	draw_set_transform(base_off + p, rot, Vector2(sc, sc) / STAR_SHEET_SC)
	draw_texture(star_tex[0], -at)
	if fog_k > 0.003:
		draw_texture(star_tex[1], -at, Color(fog_col.r, fog_col.g, fog_col.b, fog_k))
	draw_set_transform(base_off, 0.0, Vector2.ONE)


func _make_impostors() -> void:
	imp_vp = SubViewport.new()
	imp_vp.size = Vector2i(IMP_SIZE * 2, IMP_SIZE)
	imp_vp.transparent_bg = true
	imp_vp.disable_3d = true
	imp_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(imp_vp)
	imp_r = (load("res://scripts/game.gd") as GDScript).new()
	imp_r.impostor_mode = true
	imp_r.themes = themes
	imp_r.heroes = heroes
	imp_vp.add_child(imp_r)


## Bound ints / bools / strings make the key; floats (animation phases) are dropped: far away, frozen is fine.
func _imp_key(fn: Callable) -> String:
	var key := fn.get_method() + "|" + str(theme_to)
	for a in fn.get_bound_arguments():
		if typeof(a) != TYPE_FLOAT:
			key += "|" + str(a)
	return key


func _imp_try(fn: Callable, p: Vector2, rot: float, scv: Vector2, key: String = "") -> bool:
	if imp_vp == null or absf(scv.y) > IMP_MAX * imp_stretch or theme_t < 1.0:
		return false
	var m := fn.get_method()
	if m in IMP_NEVER or (night > 0.02 and m in IMP_NIGHT):
		return false
	if key == "":
		key = _imp_key(fn)
	var e: Variant = imp_cache.get(key)
	if e == null:
		if not imp_pending.has(key) and imp_queue.size() < 96:
			imp_pending[key] = true
			imp_queue.append([key, fn])
		return false
	var f := fog_k
	var gm := grade_mul if grading else Color.WHITE
	var ga := grade_add if grading else Color.BLACK
	var lift := clampf((ga.r + ga.g + ga.b) * 3.0, 0.0, 1.0)
	var ff := f + (1.0 - f) * 0.18 * lift
	var m1 := gm * ((1.0 - f) / maxf(0.001, 1.0 - ff))
	m1.a = 1.0
	var c := Color.TRANSPARENT
	if ff > 0.003:
		c = (Color(ga.r, ga.g, ga.b) * (1.0 - f) + Color(fog_col.r, fog_col.g, fog_col.b) * f) / ff
		c.a = ff
	imp_q.append([base_off + p, rot, scv / IMP_SC, e, m1, c])
	if not imp_defer:
		_imp_flush()
	return true


## Draws the queued impostors. Colour and silhouette share one texture, so each is a single batch;
## inside _draw_decor_all the queue is held back so the shadows in between batch together too
## (a farther thing never reaches down over a nearer one's shadow). Anything drawn live flushes first.
func _imp_flush() -> void:
	if imp_q.is_empty():
		return
	var dst := Rect2(-IMP_ANCHOR, Vector2(IMP_SIZE, IMP_SIZE))
	var src_c := Rect2(0.0, 0.0, IMP_SIZE, IMP_SIZE)
	var src_s := Rect2(IMP_SIZE + IMP_GAP, 0.0, IMP_SIZE, IMP_SIZE)
	for q: Array in imp_q:
		draw_set_transform(q[0], q[1], q[2])
		draw_texture_rect_region(q[3], dst, src_c, q[4])
		var c: Color = q[5]
		if c.a > 0.0:
			draw_texture_rect_region(q[3], dst, src_s, c)
	draw_set_transform(base_off, 0.0, Vector2.ONE)
	imp_q.clear()


func _imp_step() -> void:
	if imp_vp == null:
		return
	if imp_busy != "":
		imp_wait -= 1
		if imp_wait > 0:
			return
		var img := imp_vp.get_texture().get_image()
		if img == null or img.is_empty() or img.get_width() < IMP_SIZE * 2:
			# Nothing rendered (window minimised / not drawn): give the job back and try again later.
			imp_pending.erase(imp_busy)
			imp_busy = ""
			imp_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
			return
		# One texture: colour | gap | silhouette (the gap keeps the small mipmaps from bleeding).
		var both := Image.create_empty(IMP_SIZE * 2 + IMP_GAP, IMP_SIZE, false, img.get_format())
		both.blit_rect(img, Rect2i(0, 0, IMP_SIZE, IMP_SIZE), Vector2i.ZERO)
		both.blit_rect(img, Rect2i(IMP_SIZE, 0, IMP_SIZE, IMP_SIZE), Vector2i(IMP_SIZE + IMP_GAP, 0))
		both.generate_mipmaps()
		imp_cache[imp_busy] = ImageTexture.create_from_image(both)
		imp_busy = ""
		imp_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
		return
	if imp_queue.is_empty():
		return
	var job: Array = imp_queue.pop_front()
	var fn: Callable = job[1]
	imp_r.theme_from = theme_to
	imp_r.theme_to = theme_to
	imp_r.theme_t = 1.0
	imp_r.imp_job = Callable(imp_r, fn.get_method()).bindv(fn.get_bound_arguments())
	imp_r.queue_redraw()
	imp_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	imp_busy = str(job[0])
	imp_wait = 2


## Runs in the hidden copy: the decor once in colour, once as a white silhouette next to it.
func _imp_draw() -> void:
	if not imp_job.is_valid():
		return
	var v := Vector2(IMP_SC, IMP_SC)
	paint_white = false
	ink_col = INK
	_sticker(imp_job, IMP_ANCHOR, 0.0, v, 3.4 * IMP_SC)
	paint_white = true
	ink_col = Color.WHITE
	_sticker(imp_job, IMP_ANCHOR + Vector2(IMP_SIZE, 0.0), 0.0, v, 3.4 * IMP_SC)
	paint_white = false
	ink_col = INK


# ---------------------------------------------------------------------------
# Obstacles: a set per biome (with seasonal swaps), animals that waddle across lanes,
# and a funny reaction for every bump. Obstacle items carry "ob"; "lx" is the current
# (float) lane: crossers walk between "lane" and "to", pausing (and turning to face
# where they go next) at each end. ob_fx holds the bits that fly away after a bump.
# ---------------------------------------------------------------------------

const OB_SETS := [
	["puddle", "ball", "molehill"],
	["log", "hedgehog", "leaves"],
	["rock", "goat", "barrier"],
	["puddle", "ducks", "ring"],
	["geese", "barrow", "hay"],
	["pumpkin", "piglet", "sheep"],
	["blocks", "barrier", "balloons", "cone"],
]
const OB_MOVERS := ["ball", "goat", "ducks", "geese", "sheep"]
## How movers move. pace: amble between two lanes, pausing at each end. cross: wait on the verge,
## then walk over the whole road and off the other side; roll: the same, rolling (curled hedgehog).
## Crossers set off so they are "frac" of the way over when the hero gets there: always on the move.
## bounce: roll from verge to verge and back the whole time, so it is seen moving from far away.
const OB_MODE := {"goat": "pace", "sheep": "pace", "ducks": "cross", "geese": "cross", "ball": "bounce"}
## Crossing speed in lanes per second.
const OB_RATE := {"ducks": 0.6, "geese": 0.8, "ball": 1.25, "hedgehog": 1.35}
## Hedgehogs: some sleep on the road, some curl up and roll across.
const OB_HEDGE_ROLL := 0.45
## How far past the outer lane centres crossers wait (in lanes).
const OB_VERGE := 1.05
## Soft ones never hurt (no wobble / blink) and are not skipped while hurt_cd runs.
const OB_SOFT := ["puddle", "leaves", "hay", "balloons"]
const OB_SHADOW := {
	"molehill": 44.0, "log": 46.0, "hedgehog": 40.0, "leaves": 46.0, "rock": 40.0, "goat": 32.0,
	"ring": 42.0, "geese": 26.0, "barrow": 40.0, "hay": 32.0, "pumpkin": 34.0, "sheep": 30.0,
	"blocks": 32.0, "barrier": 46.0, "balloons": 16.0, "cone": 28.0, "snowman": 28.0,
}
const OB_WALK := 2.3
const OB_PAUSE := 1.2
const OB_INK := 3.6
const OB_BAL := [Vector2(-22, -80), Vector2(21, -84), Vector2(-1, -104), Vector2(5, -64)]
const OB_LEAF_SPOTS := [
	Vector4(-31, -9, 9, 0.4), Vector4(-15, -23, 10, -0.6), Vector4(10, -26, 10, 0.9), Vector4(28, -13, 9, -0.3),
	Vector4(16, -5, 8, 0.2), Vector4(-23, -3, 8, -1.1), Vector4(37, -4, 7, 0.7), Vector4(-3, -33, 8, -0.2),
	Vector4(0, -6, 9, 1.3),
]

var ob_fx: Array[Dictionary] = []
var ob_sfx: Dictionary = {}
var ob_last := ""
var ob_ring_pts := PackedVector2Array()
## Obstacles are only partly night-graded, so they stay readable on the dark road.
const OB_GRADE := 0.6
var ob_g_mul := Color(1, 1, 1)
var ob_g_add := Color(0, 0, 0)
var ob_g_desat := 0.0
var ob_g_was := false


func _ob_grade_on() -> void:
	ob_g_mul = grade_mul
	ob_g_add = grade_add
	ob_g_desat = grade_desat
	ob_g_was = grading
	grade_mul = Color(1, 1, 1).lerp(grade_mul, OB_GRADE)
	grade_add = Color(grade_add.r * OB_GRADE, grade_add.g * OB_GRADE, grade_add.b * OB_GRADE)
	grade_desat *= OB_GRADE
	grading = true


func _ob_grade_off() -> void:
	grade_mul = ob_g_mul
	grade_add = ob_g_add
	grade_desat = ob_g_desat
	grading = ob_g_was


## Static outlines of the many-sided obstacle shapes: points built once, their ink outline
## (offset polygon) cached per ink width, so nothing heavy runs per frame.
var ob_shapes: Dictionary = {}
var ob_ink_cache: Dictionary = {}


func _ob_arc_pts(c: Vector2, rx: float, ry: float, a0: float, a1: float, n: int, r_alt: float = 1.0) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in n:
		var a := lerpf(a0, a1, float(i) / float(n - 1)) if a1 - a0 < TAU - 0.01 else a0 + TAU * float(i) / float(n)
		var k := 1.0 if i % 2 == 0 else r_alt
		pts.append(c + Vector2(cos(a) * rx * k, sin(a) * ry * k))
	return pts


func _ob_build_shapes() -> void:
	ob_shapes = {
		"mound": _ob_arc_pts(Vector2(0, 2), 46.0, 34.0, PI, TAU, 13),
		"pile": _ob_arc_pts(Vector2(0, 2), 46.0, 32.0, PI, TAU, 13),
		"spikes": _ob_arc_pts(Vector2(0, -2), 41.4, 36.0, PI, TAU, 19, 28.0 / 36.0),
		"spikeball": _ob_arc_pts(Vector2(0, -26), 30.0, 30.0, 0.0, TAU, 20, 23.0 / 30.0),
		"helmet": _ob_arc_pts(Vector2(0, -6), 13.0, 10.0, PI, TAU, 9),
	}


## A cached many-sided sticker shape, optionally shifted by off.
func _ob_shape(key: String, col: Color, off: Vector2 = Vector2.ZERO) -> void:
	if ob_shapes.is_empty():
		_ob_build_shapes()
	var pts: PackedVector2Array = ob_shapes[key]
	var xf := Transform2D(0.0, off)
	if ink:
		if col.a <= 0.85:
			return
		var ck := key + str(snappedf(ink_w, 0.1))
		if not ob_ink_cache.has(ck):
			ob_ink_cache[ck] = Geometry2D.offset_polygon(pts, ink_w, Geometry2D.JOIN_ROUND)
		for q: PackedVector2Array in ob_ink_cache[ck]:
			draw_colored_polygon(q if off == Vector2.ZERO else xf * q, ink_col)
		return
	draw_colored_polygon(pts if off == Vector2.ZERO else xf * pts, _g(col))


func _ob_init() -> void:
	if not ob_sfx.is_empty():
		return
	_ob_build_shapes()
	ob_ring_pts.clear()
	for i in 25:
		var a := TAU * float(i) / 24.0
		ob_ring_pts.append(Vector2(-6.0 + cos(a) * 34.0, -15.0 + sin(a) * 12.0))
	# Each part: [freq from, freq to, seconds, buzz, noise, vibrato]; freq 0 = a short rest.
	var rest := [0.0, 0.0, 0.05, 0.0, 0.0, 0.0]
	var defs := {
		"splash": [[[1000.0, 220.0, 0.3, 0.0, 0.5, 0.0]], 0.42],
		"boing": [[[170.0, 520.0, 0.1, 0.3, 0.0, 0.0], [520.0, 260.0, 0.25, 0.3, 0.0, 0.05]], 0.34],
		"quack": [[[640.0, 440.0, 0.1, 1.2, 0.1, 0.0], rest, [620.0, 420.0, 0.12, 1.2, 0.1, 0.0]], 0.24],
		"honk": [[[380.0, 320.0, 0.11, 1.4, 0.06, 0.0], rest, [400.0, 330.0, 0.11, 1.4, 0.06, 0.0], rest,
			[420.0, 330.0, 0.15, 1.4, 0.06, 0.0]], 0.22],
		"baa": [[[330.0, 290.0, 0.5, 0.7, 0.03, 0.06]], 0.28],
		"meh": [[[460.0, 400.0, 0.42, 0.7, 0.03, 0.08]], 0.26],
		"oink": [[[210.0, 140.0, 0.12, 1.6, 0.18, 0.0], rest, [200.0, 130.0, 0.14, 1.6, 0.18, 0.0]], 0.3],
		"pop": [[[1500.0, 500.0, 0.06, 0.0, 0.75, 0.0], rest, [1400.0, 500.0, 0.06, 0.0, 0.75, 0.0]], 0.42],
		"rustle": [[[1800.0, 1800.0, 0.32, 0.0, 0.92, 0.25]], 0.22],
		"puff": [[[600.0, 200.0, 0.25, 0.0, 0.8, 0.0]], 0.32],
	}
	for key: String in defs:
		var pl := AudioStreamPlayer.new()
		pl.stream = _ob_tone(defs[key][0], float(defs[key][1]))
		pl.volume_db = -3.0
		add_child(pl)
		ob_sfx[key] = pl


func _ob_tone(parts: Array, vol: float) -> AudioStreamWAV:
	var rate := 22050
	var total := 0.0
	for p: Array in parts:
		total += float(p[2])
	var frames := int(float(rate) * total) + 1
	var pcm := PackedByteArray()
	pcm.resize(frames * 2)
	var ph := 0.0
	var nz := 0.0
	var idx := 0
	for p: Array in parts:
		var n := int(float(rate) * float(p[2]))
		var f0 := float(p[0])
		var f1 := float(p[1])
		var harm := float(p[3])
		var noise := float(p[4])
		var vib := float(p[5])
		for j in n:
			var u := float(j) / float(n)
			var s := 0.0
			if f0 > 0.0:
				var f := f0 * pow(f1 / f0, u) * (1.0 + vib * sin(TAU * 24.0 * float(j) / float(rate)))
				ph += TAU * f / float(rate)
				var w := sin(ph)
				s = (w + harm * (0.5 * signf(w) + 0.3 * sin(ph * 2.0))) / (1.0 + harm)
				nz = lerpf(nz, randf_range(-1.0, 1.0), 0.35)
				s = lerpf(s, nz * 1.6, noise)
				s *= minf(1.0, u / 0.08) * minf(1.0, (1.0 - u) / 0.4)
			if idx < frames:
				pcm.encode_s16(idx * 2, int(clampf(s * vol, -1.0, 1.0) * 32767.0))
			idx += 1
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.stereo = false
	stream.data = pcm
	return stream


func _ob_play(key: String) -> void:
	var pl: AudioStreamPlayer = ob_sfx.get(key)
	if pl:
		pl.play()


func _ob_pick(w: float) -> String:
	var bi := _biome_at(w)
	var pool: Array = OB_SETS[bi]
	var k := str(pool[randi() % pool.size()])
	if k == ob_last:
		k = str(pool[randi() % pool.size()])
	var se := _season()
	if se == "snow" and k in ["puddle", "molehill", "leaves", "ring"]:
		k = "snowman"
	elif se == "leaves" and k in ["molehill", "ball", "log"] and randf() < 0.4:
		k = "leaves"
	elif se == "petals" and bi in [B_MEADOW, B_VILLAGE, B_FARM] and randf() < 0.25:
		k = "puddle"
	ob_last = k
	return k


## Rows spawn far ahead, so the season can change before they arrive: while still deep in
## the haze, swap summer things for snowmen in winter (and back when winter ends).
func _ob_season_fix(it: Dictionary) -> void:
	var k := str(it.kind)
	var snow := _season() == "snow"
	if snow and k in ["puddle", "molehill", "leaves", "ring"]:
		it.kind = "snowman"
	elif not snow and k == "snowman":
		var pool: Array = OB_SETS[_biome_at(float(it.road_y) + menu_scroll)]
		for j in pool.size():
			var c := str(pool[(j + int(float(it.sd) * 7.0)) % pool.size()])
			if not (c in OB_MOVERS):
				it.kind = c
				return


## One obstacle in lane a; crossers walk between a and b (b is always a lane without a star).
func _ob_spawn(a: int, b: int, ry: float) -> void:
	_ob_init()
	var k := _ob_pick(ry + menu_scroll)
	var it := {"kind": k, "lane": a, "to": b, "road_y": ry, "ob": true, "lx": float(a), "sd": randf(),
		"face": signf(float(b - a))}
	var mode := str(OB_MODE.get(k, ""))
	if k == "hedgehog" and randf() < OB_HEDGE_ROLL:
		mode = "roll"
	if mode == "pace":
		it.mv = mode
		it.t = randf() * 8.0
	elif mode != "":
		var dir := -1.0 if randf() < 0.5 else 1.0
		it.mv = mode
		it.dir = dir
		it.x0 = -OB_VERGE if dir > 0.0 else float(LANES - 1) + OB_VERGE
		it.lx = float(it.x0)
		it.face = dir
		it.rate = float(OB_RATE.get(k, 1.0)) * randf_range(0.85, 1.15)
		it.frac = randf_range(0.3, 0.7)
		it.go = false
		it.t = 0.0
		if mode == "bounce":
			it.t = randf() * 2.0 * (float(LANES - 1) + 2.0 * OB_VERGE) / float(it.rate)
	items.append(it)


func _ob_lane_x(f: float) -> float:
	return _view().x * 0.5 + (f - float(LANES - 1) * 0.5) * LANE_W


func _ob_x(it: Dictionary) -> float:
	return _ob_lane_x(float(it.get("lx", float(it.lane))))


func _ob_move(it: Dictionary, delta: float, d: float) -> void:
	if str(it.mv) != "pace":
		_ob_cross(it, delta, d)
		return
	it.t = float(it.t) + delta
	var a := float(it.lane)
	var b := float(it.to)
	var sg := signf(b - a)
	var walk := OB_WALK * absf(b - a)
	var u := fmod(float(it.t), 2.0 * (walk + OB_PAUSE))
	var k := 0.0
	var moving := true
	if u < OB_PAUSE:
		moving = false
		it.face = sg
	elif u < OB_PAUSE + walk:
		k = smoothstep(0.0, 1.0, (u - OB_PAUSE) / walk)
		it.face = sg
	elif u < 2.0 * OB_PAUSE + walk:
		k = 1.0
		moving = false
		it.face = -sg
	else:
		k = 1.0 - smoothstep(0.0, 1.0, (u - 2.0 * OB_PAUSE - walk) / walk)
		it.face = -sg
	it.lx = lerpf(a, b, k)
	it.walking = moving


## Crossers and rollers: wait on the verge facing the road, set off in time to be frac of the way
## over when the hero arrives (at the current speed), then go on across and off the far side.
func _ob_cross(it: Dictionary, delta: float, d: float) -> void:
	var dir := float(it.dir)
	var span := float(LANES - 1) + 2.0 * OB_VERGE
	var rate := float(it.rate)
	if str(it.mv) == "bounce":
		it.t = float(it.t) + delta
		var u := fmod(float(it.t) * rate, 2.0 * span)
		it.lx = float(it.x0) + dir * (u if u < span else 2.0 * span - u)
		it.face = dir if u < span else -dir
		it.walking = true
		return
	if not bool(it.go):
		it.walking = false
		it.face = dir
		if d / maxf(speed, 1.0) <= span / rate * float(it.frac):
			it.go = true
		return
	it.t = float(it.t) + delta
	var dist := minf(rate * float(it.t), span + 1.2)
	it.lx = float(it.x0) + dir * dist
	it.walking = dist < span + 1.2


func _ob_hits(it: Dictionary, car_pos: Vector2) -> bool:
	if bool(it.get("hit", false)):
		return false
	var k := str(it.kind)
	if hurt_cd > 0.0 and not (k in OB_SOFT):
		return false
	var w := 0.34 if k == "puddle" or k == "ducks" else 0.30
	return absf(_ob_x(it) - car_pos.x) < LANE_W * w


func _ob_slow(f: float) -> void:
	speed = maxf(MIN_SPEED, speed * f)


func _ob_say(txt: String, snd: String) -> void:
	floaters.append({"p": Vector2(car_x, _car_y() - 120.0), "life": 1.0, "txt": txt})
	if snd != "":
		_ob_play(snd)


func _ob_blobs(at: Vector2, n: int, c0: Color, c1: Color, spd: float, r: float, grav: float = 700.0) -> void:
	# Spread over the hero's width and fly outwards, so the burst is not hidden behind the hero.
	for i in n:
		var side := -1.0 if i % 2 == 0 else 1.0
		var ang := -PI * 0.5 + side * randf_range(0.15, 1.05)
		var life := randf_range(0.5, 0.85)
		ob_fx.append({"k": "blob", "p": at + Vector2(side * randf_range(10.0, 70.0), randf_range(-12.0, 8.0)),
			"v": Vector2(cos(ang), sin(ang)) * randf_range(spd * 0.5, spd * 1.1), "grav": grav,
			"life": life, "maxl": life, "r": r * randf_range(0.6, 1.25), "col": c0 if i % 2 == 0 else c1})


func _ob_bits(at: Vector2, n: int, kind: String, cols: Array, spd: float, r: float) -> void:
	for i in n:
		var side := -1.0 if i % 2 == 0 else 1.0
		var ang := -PI * 0.5 + side * randf_range(0.1, 1.1)
		var life := randf_range(0.9, 1.4)
		ob_fx.append({"k": kind, "p": at + Vector2(side * randf_range(5.0, 65.0), randf_range(-14.0, 10.0)),
			"v": Vector2(cos(ang), sin(ang)) * randf_range(spd * 0.35, spd), "grav": 220.0,
			"rot": randf() * TAU, "spin": randf_range(-7.0, 7.0), "life": life, "maxl": life,
			"r": r * randf_range(0.7, 1.2), "col": cols[i % cols.size()]})


func _ob_fly(fn: String, wk: float, p: Vector2, v: Vector2, spin: float, life: float, opts: Dictionary = {}) -> void:
	var f := {"k": "fly", "fn": fn, "wk": wk, "p": p, "v": v, "rot": 0.0, "spin": spin, "sc": 1.0,
		"life": life, "maxl": life, "grav": 1100.0, "floor": p.y, "bounce": 0.45, "hop": 0.0, "face": 1.0,
		"cy": 0.0, "t": randf() * 5.0, "fv": -150.0, "dsc": -0.55}
	if fn in ["goat", "duck", "duckling", "goose", "pig", "sheep", "chick", "mole"]:
		# Animals scamper off to the side (and a little ahead), they are not knocked far.
		f.fv = -50.0
		f.dsc = -0.2
	f.merge(opts, true)
	ob_fx.append(f)


## The funny reaction to driving into an obstacle. Returns true when the item should go away.
func _ob_react(it: Dictionary) -> bool:
	var k := str(it.kind)
	var gp := Vector2(_ob_x(it), _car_y() + 4.0)
	var dir := signf(gp.x - car_x)
	if absf(gp.x - car_x) < 8.0:
		dir = -1.0 if randf() < 0.5 else 1.0
	var mid := gp + Vector2(0, -34)
	match k:
		"puddle":
			it.hit = true
			_ob_blobs(gp + Vector2(0, -12), 26, Color("#5ec8ff"), Color("#c4ecff"), 430.0, 8.0)
			_ob_slow(0.72)
			shake_amp = maxf(shake_amp, 3.0)
			_ob_say("Плюх!", "splash")
			return false
		"ball":
			hurt_cd = 0.3
			wobble = maxf(wobble, 0.5)
			shake_amp = maxf(shake_amp, 4.0)
			_ob_fly("ball", 0.0, gp, Vector2(dir * 300.0, -700.0), dir * 6.0, 1.5, {"cy": 26.0, "bounce": 0.62})
			_ob_say("Бо-о-інь!", "boing")
		"molehill":
			it.hit = true
			_bump(true)
			_ob_blobs(mid, 10, Color("#8a5a36"), Color("#b07a4a"), 280.0, 5.5)
			_ob_fly("mole", 1.0, gp + Vector2(0, -6), Vector2(dir * 240.0, -560.0), dir * 3.0, 1.1, {"cy": 44.0})
			_ob_say("Ой!", "boing")
			return false
		"log":
			_bump()
			_ob_blobs(mid, 8, Color("#9b6a43"), Color("#e9be8a"), 240.0, 4.5)
			_ob_fly("log", 0.0, gp, Vector2(dir * 420.0, -280.0), dir * 5.0, 1.2, {"cy": 17.0, "bounce": 0.3})
			_ob_say("Бух!", "")
		"hedgehog":
			_bump(true)
			_ob_fly("hedgehog", 1.0, gp, Vector2(dir * 380.0, -320.0), dir * 9.0, 1.3, {"cy": 26.0, "bounce": 0.5})
			_ob_say("Пих-пих!", "boing")
		"leaves":
			_ob_slow(0.88)
			shake_amp = maxf(shake_amp, 2.0)
			var lc: Array = [Color("#e0561f"), Color("#ec842b"), Color("#f5ad3c"), Color("#ffd166")]
			if _season() != "leaves":
				lc = [Color("#4f9a3c"), Color("#7cc25a"), Color("#b5a04a"), Color("#c9803a")]
			_ob_bits(mid, 24, "leaf", lc, 420.0, 9.0)
			_ob_say("Шурх!", "rustle")
		"rock":
			if _season() == "snow":
				_bump(true)
				_ob_blobs(mid, 22, Color.WHITE, Color("#dbe8f6"), 380.0, 7.0)
				_ob_say("Бац!", "puff")
			else:
				_bump()
				_ob_fly("rock", 0.0, gp, Vector2(dir * 300.0, -260.0), dir * 4.0, 1.2, {"cy": 24.0, "bounce": 0.35})
				_ob_say("Бам!", "")
		"goat":
			_bump(true)
			_ob_fly("goat", 1.0, gp, Vector2(dir * 340.0, -420.0), 0.0, 1.3, {"face": dir, "hop": 420.0})
			_ob_say("Ме-е-е!", "meh")
		"ducks":
			_bump(true)
			_ob_bits(mid, 10, "feather", [Color("#fffaf3"), Color("#ffe14a")], 280.0, 7.0)
			_ob_fly("duck", 1.0, gp, Vector2(dir * 300.0, -380.0), 0.0, 1.3, {"face": dir, "hop": 380.0})
			_ob_fly("duckling", 1.0, gp, Vector2(-dir * 260.0, -340.0), 0.0, 1.3, {"face": -dir, "hop": 330.0, "sc": 0.85})
			_ob_fly("duckling", 1.0, gp, Vector2(dir * 140.0, -460.0), 0.0, 1.3, {"face": dir, "hop": 360.0, "sc": 0.85})
			_ob_say("Кря-кря!", "quack")
		"ring":
			hurt_cd = 0.3
			wobble = maxf(wobble, 0.5)
			shake_amp = maxf(shake_amp, 4.0)
			_ob_fly("ring", 0.0, gp, Vector2(dir * 260.0, -740.0), dir * 5.0, 1.5, {"cy": 15.0, "bounce": 0.6})
			_ob_say("Стриб!", "boing")
		"geese":
			_bump(true)
			_ob_bits(mid + Vector2(0, -20), 14, "feather", [Color.WHITE, Color("#ece8e0")], 320.0, 8.0)
			_ob_fly("goose", 1.0, gp, Vector2(dir * 280.0, -520.0), 0.0, 1.4, {"face": dir, "hop": 500.0, "grav": 900.0})
			_ob_say("Га-га-га!", "honk")
		"barrow":
			_bump()
			for j in 5:
				_ob_fly("apple", 1.0 if j % 3 == 2 else 0.0, mid + Vector2(randf_range(-20.0, 20.0), 10.0),
					Vector2(randf_range(-320.0, 320.0), randf_range(-660.0, -400.0)), randf_range(-8.0, 8.0), 1.3,
					{"cy": 9.0, "bounce": 0.5, "floor": gp.y + randf_range(-10.0, 20.0)})
			_ob_fly("barrow", 0.0, gp, Vector2(dir * 260.0, -220.0), dir * 3.0, 1.1, {"cy": 25.0, "bounce": 0.3})
			_ob_say("Ой, яблучка!", "")
		"hay":
			_ob_slow(0.85)
			shake_amp = maxf(shake_amp, 3.0)
			_ob_bits(mid, 26, "straw", [Color("#f2cc62"), Color("#e2b046"), Color("#ffe08a")], 420.0, 7.0)
			_ob_fly("chick", 1.0, gp + Vector2(0, -50), Vector2(dir * 160.0, -420.0), 0.0, 1.3, {"face": dir, "hop": 300.0, "floor": gp.y})
			_ob_say("Шурх!", "rustle")
		"pumpkin":
			_bump()
			_ob_fly("pumpkin", 0.0, gp, Vector2(dir * 340.0, -400.0), dir * 6.0, 1.3, {"cy": 23.0, "bounce": 0.45})
			_ob_say("Бум!", "boing")
		"piglet":
			it.hit = true
			_bump(true)
			var mud := Color("#eef6ff") if _season() == "snow" else Color("#8a5a36")
			_ob_blobs(mid, 16, mud, mud.lightened(0.2), 340.0, 6.5)
			_ob_fly("pig", 0.0, gp + Vector2(0, -4), Vector2(dir * 300.0, -380.0), 0.0, 1.3, {"face": dir, "hop": 360.0})
			_ob_say("Рох-рох!", "oink")
			return false
		"sheep":
			_bump(true)
			_ob_blobs(mid, 14, Color.WHITE, Color("#f4efe6"), 240.0, 8.0, 160.0)
			_ob_fly("sheep", 1.0, gp, Vector2(dir * 300.0, -420.0), 0.0, 1.3, {"face": dir, "hop": 400.0})
			_ob_say("Бе-е-е!", "baa")
		"blocks":
			_bump()
			for j in 3:
				_ob_fly("block", float(j), mid + Vector2(-15.0 + 15.0 * float(j), 0.0),
					Vector2(randf_range(-340.0, 340.0), randf_range(-660.0, -420.0)), randf_range(-9.0, 9.0), 1.3,
					{"cy": 14.0, "bounce": 0.45, "floor": gp.y})
			_ob_say("Бах!", "")
		"barrier":
			_bump()
			_ob_fly("barrier", 0.0, gp, Vector2(dir * 300.0, -320.0), dir * 5.0, 1.1, {"cy": 30.0, "bounce": 0.3})
			_ob_say("Бум!", "")
		"balloons":
			shake_amp = maxf(shake_amp, 2.0)
			var pal: Array[Color] = [Color("#ff4d5a"), Color("#3d8bff"), Color("#ffd23f"), Color("#3cb44a"), Color("#c084fc")]
			for j in 34:
				var life := randf_range(0.9, 1.5)
				pops.append({"p": gp + Vector2(randf_range(-30.0, 30.0), randf_range(-110.0, -60.0)),
					"v": Vector2(randf_range(-240.0, 240.0), randf_range(-260.0, 40.0)), "life": life, "maxl": life,
					"rad": randf_range(5.0, 9.0), "col": pal[j % pal.size()], "conf": true})
			_ob_fly("balloon", 2.0, gp + Vector2(dir * 40.0, -90.0), Vector2(dir * 150.0, -150.0), 0.4 * dir, 1.6,
				{"grav": -120.0, "cy": 19.0, "floor": 99999.0, "fv": 0.0, "dsc": -0.3})
			_ob_say("Пух! Пух!", "pop")
		"snowman":
			_bump(true)
			_ob_blobs(mid, 22, Color.WHITE, Color("#dbe8f6"), 400.0, 7.0)
			_ob_fly("snowman", 1.0, gp + Vector2(0, -40), Vector2(dir * 280.0, -500.0), dir * 5.0, 1.3,
				{"cy": 20.0, "bounce": 0.4, "floor": gp.y})
			_ob_say("Ой, сніговик!", "puff")
		_:
			_bump()
			_ob_fly("cone", 0.0, gp, Vector2(dir * 320.0, -440.0), dir * 8.0, 1.2, {"cy": 34.0, "bounce": 0.35})
			_ob_say("Бум!", "")
	return true


func _ob_fx_step(delta: float) -> void:
	for i in range(ob_fx.size() - 1, -1, -1):
		var f: Dictionary = ob_fx[i]
		f.life = float(f.life) - delta
		if float(f.life) <= 0.0:
			ob_fx.remove_at(i)
			continue
		var k := str(f.k)
		var v: Vector2 = f.v
		v.y += float(f.grav) * delta
		if k == "leaf" or k == "feather" or k == "straw":
			v *= exp(-2.4 * delta)
			f.rot = float(f.rot) + float(f.spin) * delta
		var p: Vector2 = (f.p as Vector2) + v * delta
		if k == "fly":
			f.rot = float(f.rot) + float(f.spin) * delta
			f.t = float(f.t) + delta
			# Knocked things roll on ahead of the hero: their ground line climbs the screen and they shrink.
			f.floor = float(f.floor) + float(f.fv) * delta
			f.sc = float(f.sc) * exp(float(f.dsc) * delta)
			if p.y > float(f.floor) and v.y > 0.0:
				p.y = float(f.floor)
				if float(f.hop) > 0.0:
					v.y = -float(f.hop)
				else:
					v.y = -v.y * float(f.bounce)
					v.x *= 0.85
					f.spin = float(f.spin) * 0.8
		f.p = p
		f.v = v


func _draw_ob_fx() -> void:
	if ob_fx.is_empty():
		return
	_ob_grade_on()
	for f in ob_fx:
		var a := clampf(float(f.life) / float(f.maxl), 0.0, 1.0)
		var p: Vector2 = f.p
		match str(f.k):
			"blob":
				var r := float(f.r) * (0.4 + 0.6 * a)
				draw_circle(p, r + 2.5, ink_col)
				draw_circle(p, r, _g(f.col))
				_dot(p + Vector2(-r * 0.3, -r * 0.3), r * 0.35, Color(1, 1, 1, 0.5))
			"leaf", "feather":
				_leaf_shape(p, float(f.r), float(f.rot) + sin(float(f.life) * 6.0) * 0.4, _g(f.col))
			"straw":
				var ax := Vector2(cos(float(f.rot)), sin(float(f.rot))) * float(f.r)
				draw_line(p - ax, p + ax, ink_col, 6.0)
				draw_line(p - ax, p + ax, _g(f.col), 3.0)
			"fly":
				var sc := float(f.sc) * minf(1.0, float(f.life) / 0.25)
				if sc < 0.03:
					continue
				var rot := float(f.rot)
				var cy := Vector2(0, -float(f.cy) * sc)
				_sticker(_ob_fn(str(f.fn)).bind(float(f.t), float(f.wk)), p + cy - cy.rotated(rot), rot,
					Vector2(sc * float(f.face), sc), OB_INK * sc)
	_ob_grade_off()


func _ob_fn(fn: String) -> Callable:
	match fn:
		"ball":
			return _ob_ball
		"mole":
			return _ob_mole
		"log":
			return _ob_log
		"hedgehog":
			return _ob_hedgehog
		"rock":
			return _ob_rock
		"goat":
			return _ob_goat
		"duck":
			return _ob_duck
		"duckling":
			return _ob_duckling
		"ring":
			return _ob_ring_fly
		"goose":
			return _ob_goose
		"barrow":
			return _ob_barrow
		"apple":
			return _ob_apple
		"chick":
			return _ob_chick
		"pumpkin":
			return _ob_pumpkin
		"pig":
			return _ob_pig
		"sheep":
			return _ob_sheep
		"block":
			return _ob_block
		"barrier":
			return _ob_barrier
		"balloon":
			return _ob_balloon
		"snowman":
			return _ob_snowman
	return _ob_cone


## Draws one obstacle item (called from _draw_items with the fog already set).
func _draw_ob(it: Dictionary, d: float) -> void:
	var s := _scale_at(d)
	var g := _proj(_ob_x(it), d)
	if g.y > vs.y + 120.0:
		return
	if d > 2000.0:
		_ob_season_fix(it)
	var k := str(it.kind)
	var t := clock + float(it.get("sd", 0.0)) * 7.0
	var ln := OB_INK * s
	var face := float(it.get("face", 1.0))
	var wk := 1.0 if bool(it.get("walking", false)) else 0.0
	var hit := bool(it.get("hit", false))
	var sc := Vector2(s, s)
	var fsc := Vector2(s * face, s)
	_ob_grade_on()
	if OB_SHADOW.has(k):
		_shadow(g + Vector2(0, 2.0 * s), float(OB_SHADOW[k]) * s, 8.0 * s)
	match k:
		"puddle":
			_sticker(_ob_puddle.bind(t, 0.0), g, 0.0, sc, ln)
			_sticker(_ob_rduck.bind(t, 0.0), g + Vector2(24.0, -3.0 + sin(t * 2.0) * 1.5) * s, sin(t * 1.7) * 0.12, sc, ln * 0.8)
		"ball":
			var h := absf(sin(t * 3.0)) * 46.0
			var spin := t * 2.2 * face
			if it.has("mv"):
				# Rolling over the road: low quick bounces, the patches turn with the distance rolled.
				h = absf(sin(t * 6.5)) * 18.0 * wk
				spin = float(it.lx) * LANE_W / 26.0
			var q := clampf(1.0 - h / 12.0, 0.0, 1.0) * 0.16
			var sh := 1.0 - h / 110.0
			_shadow(g + Vector2(0, 2.0 * s), 28.0 * s * sh, 8.0 * s * sh)
			_sticker(_ob_ball.bind(t, spin), g + Vector2(0, -h * s), 0.0, Vector2(s * (1.0 + q), s * (1.0 - q)), ln)
		"molehill":
			_sticker(_ob_molehill.bind(t, 0.0), g, 0.0, sc, ln)
			if not hit:
				_sticker(_ob_mole.bind(t, clampf(sin(t * 1.4) * 1.5 + 0.5, 0.0, 1.0)), g, 0.0, sc, ln)
			_sticker(_ob_collar.bind(t, 0.0 if hit else 1.0), g, 0.0, sc, ln)
		"log":
			_sticker(_ob_log.bind(t, 0.0), g, 0.0, sc, ln)
		"hedgehog":
			if it.has("mv"):
				# Curled into a spiky ball, turning about its middle as it rolls.
				var rot := float(it.lx) * LANE_W / 24.0
				var cv := Vector2(0, -26.0) * s
				var hop := absf(sin(t * 7.0)) * 8.0 * wk * s
				_sticker(_ob_hedgehog.bind(t, 1.0), g + cv - cv.rotated(rot) + Vector2(0, -hop), rot, fsc, ln)
			else:
				_sticker(_ob_hedgehog.bind(t, 0.0), g, 0.0, sc, ln)
		"leaves":
			_sticker(_ob_leaves.bind(t, 0.0), g, 0.0, sc, ln)
		"rock":
			_sticker(_ob_rock.bind(t, 1.0 if _season() == "snow" else 0.0), g, 0.0, sc, ln)
		"goat":
			_sticker(_ob_goat.bind(t, wk), g, 0.0, fsc, ln)
		"ducks":
			# Mama leads, two ducklings trail behind her.
			for j: int in [2, 1]:
				var ph := t * 9.0 + float(j) * 1.3
				var off := Vector2(face * (22.0 - 30.0 * float(j)), -absf(sin(ph)) * 3.0 * wk)
				_shadow(g + Vector2(off.x, 2.0) * s, 13.0 * s, 5.0 * s)
				_sticker(_ob_duckling.bind(t + float(j), wk), g + off * s, sin(ph) * 0.13 * wk,
					Vector2(s * face * 0.85, s * 0.85), ln * 0.85)
			var mo := Vector2(face * 22.0, -absf(sin(t * 9.0)) * 3.0 * wk)
			_shadow(g + Vector2(mo.x, 2.0) * s, 22.0 * s, 7.0 * s)
			_sticker(_ob_duck.bind(t, wk), g + mo * s, sin(t * 9.0) * 0.1 * wk, fsc, ln)
		"ring":
			_sticker(_ob_ring.bind(t, 0.0), g, 0.0, sc, ln)
			_sticker(_ob_ringhead.bind(t, 0.0), g, sin(t * 1.3) * 0.05, sc, ln)
		"geese":
			_sticker(_ob_goose.bind(t, wk), g, sin(t * 8.0) * 0.06 * wk, fsc, ln)
		"barrow":
			_sticker(_ob_apples.bind(t, 0.0), g, 0.0, sc, ln)
			_sticker(_ob_barrow.bind(t, 0.0), g, 0.0, sc, ln)
		"hay":
			_sticker(_ob_hay.bind(t, 0.0), g, 0.0, sc, ln)
			_sticker(_ob_chick.bind(t, 0.0), g + Vector2(-8.0, -49.0) * s, 0.0, sc, ln * 0.85)
		"pumpkin":
			_sticker(_ob_pumpkin.bind(t, 0.0), g, 0.0, sc, ln)
		"piglet":
			_sticker(_ob_mud.bind(t, 0.0), g, 0.0, sc, ln)
			if not hit:
				_sticker(_ob_pig.bind(t, 0.0), g + Vector2(0, -3.0) * s, sin(t * 2.6) * 0.08, sc, ln)
		"sheep":
			_sticker(_ob_sheep.bind(t, wk), g, 0.0, fsc, ln)
		"blocks":
			_sticker(_ob_block.bind(t, 0.0), g + Vector2(-15.0, 0.0) * s, 0.0, sc, ln)
			_sticker(_ob_block.bind(t, 1.0), g + Vector2(15.0, 0.0) * s, 0.0, sc, ln)
			_sticker(_ob_block.bind(t, 2.0), g + Vector2(2.0, -29.0) * s, 0.07, sc, ln)
		"barrier":
			_sticker(_ob_barrier.bind(t, 0.0), g, 0.0, sc, ln)
		"balloons":
			_sticker(_ob_giftbox.bind(t, 0.0), g, 0.0, sc, ln)
			for j: int in [2, 0, 1, 3]:
				_sticker(_ob_balloon.bind(t, float(j)), g + _ob_bpos(j, t) * s, sin(t * 1.5 + float(j)) * 0.08, sc, ln)
		"snowman":
			_sticker(_ob_snowman.bind(t, 0.0), g, 0.0, sc, ln)
		_:
			_sticker(_d_cone, g, 0.0, sc, ln)
	_ob_grade_off()


# --- Obstacle stickers (origin = ground point, animals face right) ---

func _ob_ellipse_line(c: Vector2, rx: float, ry: float, col: Color, w: float) -> void:
	var pts := PackedVector2Array()
	for i in 17:
		var a := TAU * float(i) / 16.0
		pts.append(c + Vector2(cos(a) * rx, sin(a) * ry))
	draw_polyline(pts, col, w)


func _ob_puddle(t: float, _wk: float) -> void:
	var water := Color("#5ec8ff")
	_ell(Vector2(0, -2), 58.0, 14.0, water)
	_ell(Vector2(-30, -5), 26.0, 10.0, water)
	_ell(Vector2(30, 1), 28.0, 10.0, water)
	if ink:
		return
	_oval(Vector2(-6, -3), 46.0, 9.0, _g(Color("#8adcff")))
	for i in 2:
		var r := fmod(t * 0.5 + float(i) * 0.5, 1.0)
		_ob_ellipse_line(Vector2(-22.0 + 30.0 * float(i), -3.0), 8.0 + r * 22.0, 2.5 + r * 6.0, Color(1, 1, 1, 0.6 * (1.0 - r)), 2.0)
	_oval(Vector2(-32, -8), 11.0, 3.0, Color(1, 1, 1, 0.75))
	_oval(Vector2(-14, -10), 5.0, 1.8, Color(1, 1, 1, 0.6))


func _ob_rduck(_t: float, _wk: float) -> void:
	var y := Color("#ffd23f")
	_poly(PackedVector2Array([Vector2(-10, -9), Vector2(-16, -17), Vector2(-6, -12)]), y)
	_ell(Vector2(0, -7), 12.0, 7.5, y)
	_c(Vector2(6, -17), 7.0, y)
	_ell(Vector2(13, -16), 5.0, 2.6, Color("#ff8a2a"))
	if ink:
		return
	_dot(Vector2(7.5, -19), 1.7, EYE)
	_dot(Vector2(7, -19.6), 0.6, Color.WHITE)
	_oval(Vector2(-3, -8), 6.0, 3.5, _g(Color("#ffe57a")))
	_dot(Vector2(4, -14), 2.0, Color(1, 0.45, 0.5, 0.45))


func _ob_ball(_t: float, spin: float) -> void:
	var r := 26.0
	var c := Vector2(0, -r)
	_c(c, r, Color.WHITE)
	if ink:
		return
	var cols: Array[Color] = [Color("#ff4d5a"), Color("#ffd23f"), Color("#3d8bff")]
	for i in 3:
		var a0 := spin + float(i) * TAU / 3.0
		var pts := PackedVector2Array([c])
		for j in 6:
			var a := a0 + float(j) / 5.0 * TAU / 6.0
			pts.append(c + Vector2(cos(a), sin(a)) * (r - 0.5))
		draw_colored_polygon(pts, _g(cols[i]))
	_dot(c, 6.0, _g(Color("#fffaf0")))
	_oval(c + Vector2(-9, -11), 7.0, 4.5, Color(1, 1, 1, 0.65))


func _ob_molehill(_t: float, _wk: float) -> void:
	_ob_shape("mound", Color("#8a5a36"))
	if ink:
		return
	_oval(Vector2(-18, -14), 13.0, 6.0, _g(Color("#a06d43")))
	_oval(Vector2(0, -28), 13.0, 4.0, _g(Color("#4a3020")))
	var peb := _g(Color("#6e4529"))
	_dot(Vector2(-30, -6), 3.0, peb)
	_dot(Vector2(24, -10), 3.5, peb)
	_dot(Vector2(33, -3), 2.5, peb)


func _ob_mole(_t: float, up: float) -> void:
	var hy := -38.0 - 10.0 * up
	var fur := Color("#7a6680")
	_ell(Vector2(0, hy + 12), 13.0, 12.0, fur)
	_c(Vector2(0, hy), 14.0, fur)
	_ob_shape("helmet", Color("#ffd23f"), Vector2(0, hy))
	_rrect(Rect2(-15, hy - 8, 30, 4), 2.0, Color("#ffb000"))
	_c(Vector2(0, hy - 12), 3.5, Color("#fff6c8"))
	_ell(Vector2(0, hy + 5), 6.5, 4.5, Color("#ff8fab"))
	if ink:
		return
	for sx: float in [-1.0, 1.0]:
		_dot(Vector2(5.5 * sx, hy - 1.0), 2.6, EYE)
		_dot(Vector2(5.5 * sx - 0.9, hy - 2.0), 0.9, Color.WHITE)
	_dot(Vector2(-1.5, hy + 3.5), 1.6, Color(1, 1, 1, 0.7))
	var wh := Color(EYE, 0.55)
	for sx: float in [-1.0, 1.0]:
		draw_line(Vector2(7 * sx, hy + 5), Vector2(18 * sx, hy + 3), wh, 1.2)
		draw_line(Vector2(7 * sx, hy + 7), Vector2(17 * sx, hy + 8), wh, 1.2)
	_dot(Vector2(-9, hy + 3), 2.6, Color(1, 0.5, 0.6, 0.45))
	_dot(Vector2(9, hy + 3), 2.6, Color(1, 0.5, 0.6, 0.45))


func _ob_collar(_t: float, paws: float) -> void:
	_ell(Vector2(0, -22), 19.0, 7.5, Color("#9a6840"))
	if paws > 0.5:
		_ell(Vector2(-11, -27), 6.0, 4.0, Color("#ffb3c6"))
		_ell(Vector2(11, -27), 6.0, 4.0, Color("#ffb3c6"))
	if ink:
		return
	_dot(Vector2(-9, -20), 2.0, _g(Color("#6e4529")))
	_dot(Vector2(8, -19), 2.4, _g(Color("#6e4529")))


func _ob_log(_t: float, _wk: float) -> void:
	_cap(Vector2(-28, -17), Vector2(26, -17), 17.0, Color("#9b6a43"))
	_rrect(Rect2(-16, -46, 6, 14), 2.0, Color("#fff4e6"))
	_ell(Vector2(-13, -46), 11.0, 7.0, Color("#ff4d5a"))
	_rrect(Rect2(-1, -40, 5, 9), 2.0, Color("#fff4e6"))
	_ell(Vector2(1.5, -40), 7.0, 4.5, Color("#ff6b5a"))
	_ell(Vector2(15, -37), 6.0, 3.2, Color("#5fae3e"))
	_ell(Vector2(28, -17), 11.0, 16.0, Color("#e9be8a"))
	if ink:
		return
	var bark := _g(Color("#7f5434"))
	draw_line(Vector2(-36, -22), Vector2(-6, -22), bark, 2.0)
	draw_line(Vector2(-22, -10), Vector2(10, -10), bark, 2.0)
	draw_line(Vector2(-4, -27), Vector2(14, -27), bark, 2.0)
	_oval(Vector2(28, -17), 7.0, 11.0, _g(Color("#f2cf9e")))
	_dot(Vector2(25, -20), 1.9, EYE)
	_dot(Vector2(31, -20), 1.9, EYE)
	draw_arc(Vector2(28, -16), 3.0, 0.4, PI - 0.4, 8, EYE, 1.6)
	_dot(Vector2(23.5, -14), 1.8, Color(1, 0.45, 0.5, 0.5))
	_dot(Vector2(32.5, -14), 1.8, Color(1, 0.45, 0.5, 0.5))
	var w := _g(Color.WHITE)
	_dot(Vector2(-17, -48), 1.9, w)
	_dot(Vector2(-10, -49), 1.6, w)
	_dot(Vector2(-13, -44), 1.4, w)
	_dot(Vector2(0, -41.5), 1.3, w)


func _ob_z(p: Vector2, h: float) -> void:
	var col := Color("#e3f4ff")
	_line(p + Vector2(-h * 0.5, -h * 0.5), p + Vector2(h * 0.5, -h * 0.5), col, 3.2)
	_line(p + Vector2(h * 0.5, -h * 0.5), p + Vector2(-h * 0.5, h * 0.5), col, 3.2)
	_line(p + Vector2(-h * 0.5, h * 0.5), p + Vector2(h * 0.5, h * 0.5), col, 3.2)


func _ob_hedgehog(t: float, wk: float) -> void:
	if wk > 0.5:
		_ob_hedgeball()
		return
	var br := 1.0 + sin(t * 2.2) * 0.035
	_ob_shape("spikes", Color("#7a5236"))
	_c(Vector2(13, -36 * br), 6.0, Color("#ff4d5a"))
	_ell(Vector2(0, -20.0 * br), 34.0, 19.0 * br, Color("#9b6c47"))
	_c(Vector2(-17, -24), 5.5, Color("#e8b98a"))
	_c(Vector2(17, -24), 5.5, Color("#e8b98a"))
	_ell(Vector2(0, -13), 21.0, 13.0, Color("#f2cf9e"))
	_c(Vector2(0, -10), 4.5, Color("#3b3548"))
	_ell(Vector2(-13, -1), 7.0, 4.0, Color("#5a3d2a"))
	_ell(Vector2(13, -1), 7.0, 4.0, Color("#5a3d2a"))
	var z := 0.8 + 0.2 * sin(t * 2.2)
	_ob_z(Vector2(32, -56), 14.0 * z)
	_ob_z(Vector2(50, -76), 10.0 * z)
	if ink:
		return
	draw_arc(Vector2(-8, -17), 4.0, 0.3, PI - 0.3, 8, EYE, 2.0)
	draw_arc(Vector2(8, -17), 4.0, 0.3, PI - 0.3, 8, EYE, 2.0)
	_dot(Vector2(-1.4, -11.5), 1.4, Color(1, 1, 1, 0.7))
	_dot(Vector2(-14, -10), 3.5, Color(1, 0.5, 0.55, 0.45))
	_dot(Vector2(14, -10), 3.5, Color(1, 0.5, 0.55, 0.45))
	_line(Vector2(13, -42 * br), Vector2(15, -46 * br), Color("#5a3d2a"), 2.0)
	_dot(Vector2(11, -38 * br), 1.6, Color(1, 1, 1, 0.6))


func _ob_hedgeball() -> void:
	var c := Vector2(0, -26)
	_ob_shape("spikeball", Color("#7a5236"))
	_c(c, 22.0, Color("#9b6c47"))
	_c(c + Vector2(11, 5), 9.0, Color("#f2cf9e"))
	_c(c + Vector2(18, 6), 3.0, Color("#3b3548"))
	if ink:
		return
	draw_arc(c + Vector2(10, 2), 2.6, PI + 0.4, TAU - 0.4, 6, EYE, 1.6)


func _ob_leaves(t: float, _wk: float) -> void:
	var cols: Array[Color] = [Color("#4f9a3c"), Color("#7cc25a"), Color("#b5a04a"), Color("#c9803a")]
	if _season() == "leaves":
		cols = [Color("#e0561f"), Color("#ec842b"), Color("#f5ad3c"), Color("#ffd166")]
	_ob_shape("pile", cols[0].darkened(0.12))
	_ell(Vector2(16, -36), 6.0, 9.0, Color("#a8742f"))
	if ink:
		return
	for i in OB_LEAF_SPOTS.size():
		var q: Vector4 = OB_LEAF_SPOTS[i]
		_leaf_shape(Vector2(q.x, q.y), q.z, q.w, _g(cols[i % 4]))
	var sc := _g(Color("#7f5434"))
	draw_line(Vector2(12, -40), Vector2(20, -36), sc, 1.6)
	draw_line(Vector2(11, -34), Vector2(21, -31), sc, 1.6)
	# Somebody is hiding in there...
	_oval(Vector2(-6, -17), 15.0, 7.5, _g(Color("#3a2618")))
	if fmod(t, 3.4) < 0.16:
		draw_line(Vector2(-14, -17), Vector2(-8, -17), Color.WHITE, 2.0)
		draw_line(Vector2(-4, -17), Vector2(2, -17), Color.WHITE, 2.0)
	else:
		var look := sin(t * 0.9) * 1.5
		for ex: float in [-11.0, -1.0]:
			_dot(Vector2(ex, -17), 4.2, Color.WHITE)
			_dot(Vector2(ex + look, -16.5), 2.4, EYE)
			_dot(Vector2(ex + look - 0.8, -17.5), 0.8, Color.WHITE)


func _ob_rock(_t: float, snow: float) -> void:
	if snow > 0.5:
		var twig := Color("#8a5a36")
		_line(Vector2(-26, -36), Vector2(-46, -50), twig, 3.5)
		_line(Vector2(-40, -46), Vector2(-44, -56), twig, 3.0)
		_line(Vector2(26, -36), Vector2(46, -52), twig, 3.5)
		_c(Vector2(-24, -8), 9.0, Color("#eef5ff"))
		_c(Vector2(23, -6), 8.0, Color("#eef5ff"))
		_c(Vector2(0, -30), 30.0, Color("#f8fbff"))
		if ink:
			return
		_oval(Vector2(4, -13), 24.0, 9.0, _g(Color("#dfeaf7")))
		_eyes(-35.0, 10.0, 6.0)
		_fill(PackedVector2Array([Vector2(0, -29), Vector2(0, -23), Vector2(15, -26)]), _g(Color("#ff8a2a")))
		_smile(Vector2(-2, -21), 6.0, 2.4)
		_blush(-25.0, 17.0, 4.5)
		return
	_c(Vector2(-12, -26), 26.0, Color("#97a3b6"))
	_c(Vector2(15, -20), 20.0, Color("#adb8c8"))
	_rrect(Rect2(-40, -18, 74, 18), 9.0, Color("#97a3b6"))
	_line(Vector2(-18, -50), Vector2(-20, -58), Color("#4f9a3c"), 2.5)
	for i in 5:
		var a := TAU * float(i) / 5.0
		_c(Vector2(-20, -62) + Vector2(cos(a), sin(a)) * 4.5, 3.6, Color("#ff8fab"))
	_c(Vector2(-20, -62), 2.8, Color("#ffd23f"))
	if ink:
		return
	_dot(Vector2(-24, -38), 7.0, Color(1, 1, 1, 0.3))
	_eyes(-28.0, 10.0, 6.0)
	_smile(Vector2(0, -22), 7.0, 2.5)
	_blush(-21.0, 18.0, 4.5)
	_oval(Vector2(20, -5), 14.0, 4.0, _g(_grass()))


func _ob_goat(t: float, wk: float) -> void:
	var ph := t * 9.0
	var bob := -absf(sin(ph)) * 2.5 * wk
	var leg := Color("#efe4d2")
	var lxs: Array[float] = [-18.0, -8.0, 10.0, 20.0]
	for i in 4:
		var sw := sin(ph + (0.0 if i % 2 == 0 else PI)) * 5.0 * wk
		_line(Vector2(lxs[i], -16 + bob), Vector2(lxs[i] + sw, -3), leg, 5.0)
	var body := Color("#fffaf3")
	_ell(Vector2(-27, -40 + bob), 5.0, 4.0, body)
	_rrect(Rect2(-27, -42 + bob, 52, 27), 13.0, body)
	var hp := Vector2(30, -50 + bob)
	_arc(hp + Vector2(-3, -6), 9.0, PI * 1.05, PI * 1.6, Color("#c9ad86"), 4.0)
	_ell(hp + Vector2(-11, -2), 8.0, 3.5, Color("#f4e3c0"))
	_poly(PackedVector2Array([hp + Vector2(-3, 8), hp + Vector2(5, 8), hp + Vector2(1, 20)]), Color("#e6dccb"))
	_ell(hp, 11.0, 12.0, body)
	_ell(hp + Vector2(5, 6), 7.5, 6.0, Color("#ffd9cf"))
	_c(Vector2(21, -27 + bob), 4.5, Color("#ffd23f"))
	if ink:
		return
	var hoof := _g(Color("#7a6a7e"))
	for i in 4:
		var sw := sin(ph + (0.0 if i % 2 == 0 else PI)) * 5.0 * wk
		draw_rect(Rect2(lxs[i] + sw - 3.0, -5, 6, 4), hoof)
	draw_line(Vector2(15, -33 + bob), Vector2(25, -31 + bob), _g(Color("#ff4d5a")), 2.5)
	_dot(Vector2(21, -26 + bob), 1.2, EYE)
	_oval(Vector2(-10, -31 + bob), 8.0, 5.0, _g(Color("#efe2cc")))
	_dot(hp + Vector2(1, -3), 2.3, EYE)
	_dot(hp + Vector2(0.3, -3.8), 0.8, Color.WHITE)
	_dot(hp + Vector2(9, 5), 1.3, _g(Color("#c9707a")))
	_dot(hp + Vector2(-3, 4), 2.6, Color(1, 0.5, 0.55, 0.45))


func _ob_duck(t: float, wk: float) -> void:
	var st := sin(t * 9.0) * 4.0 * wk
	var orange := Color("#ff9f1c")
	_ell(Vector2(-6 + st, -2), 6.0, 3.0, orange)
	_ell(Vector2(6 - st, -2), 6.0, 3.0, orange)
	var white := Color("#fffaf3")
	_poly(PackedVector2Array([Vector2(-14, -20), Vector2(-28, -32), Vector2(-20, -10)]), white)
	_ell(Vector2(0, -16), 21.0, 13.0, white)
	_cap(Vector2(10, -24), Vector2(13, -34), 6.0, white)
	_c(Vector2(14, -38), 10.0, white)
	_ell(Vector2(25, -36), 8.0, 3.8, orange)
	_ell(Vector2(13, -47), 9.0, 2.6, Color("#3d8bff"))
	_rrect(Rect2(8, -54, 10, 7), 3.0, Color("#3d8bff"))
	if ink:
		return
	_dot(Vector2(17, -40), 2.3, EYE)
	_dot(Vector2(16.3, -40.8), 0.8, Color.WHITE)
	_oval(Vector2(-4, -17), 10.0, 6.0, _g(Color("#ece4d8")))
	_dot(Vector2(14, -33), 2.6, Color(1, 0.5, 0.5, 0.4))
	_dot(Vector2(13, -51), 1.6, _g(Color.WHITE))


func _ob_duckling(t: float, wk: float) -> void:
	var st := sin(t * 10.0) * 3.0 * wk
	var orange := Color("#ff9f1c")
	_ell(Vector2(-4 + st, -1), 4.5, 2.5, orange)
	_ell(Vector2(4 - st, -1), 4.5, 2.5, orange)
	_poly(PackedVector2Array([Vector2(-10, -12), Vector2(-19, -19), Vector2(-14, -6)]), Color("#ffd23f"))
	_ell(Vector2(0, -10), 14.0, 9.0, Color("#ffe14a"))
	_c(Vector2(9, -22), 8.0, Color("#ffe14a"))
	_poly(PackedVector2Array([Vector2(15, -24), Vector2(24, -22), Vector2(15, -19)]), orange)
	if ink:
		return
	_dot(Vector2(11, -24), 2.0, EYE)
	_dot(Vector2(10.4, -24.7), 0.7, Color.WHITE)
	_oval(Vector2(-3, -11), 7.0, 4.0, _g(Color("#ffd23f")))
	_dot(Vector2(8, -19), 2.2, Color(1, 0.5, 0.5, 0.4))


func _ob_ring(_t: float, _wk: float) -> void:
	if ob_ring_pts.size() < 25:
		return
	if ink:
		draw_polyline(ob_ring_pts, ink_col, 16.0 + ink_w * 2.0)
		return
	draw_polyline(ob_ring_pts, _g(Color("#fffaf0")), 16.0)
	var pink := _g(Color("#ff6b9a"))
	for i in 4:
		draw_polyline(ob_ring_pts.slice(i * 6, i * 6 + 4), pink, 16.0)
	draw_polyline(ob_ring_pts.slice(14, 19), Color(1, 1, 1, 0.55), 3.0)


func _ob_ringhead(_t: float, _wk: float) -> void:
	var y := Color("#ffd23f")
	_cap(Vector2(22, -12), Vector2(26, -38), 6.5, y)
	_c(Vector2(27, -45), 11.0, y)
	_ell(Vector2(39, -43), 8.0, 4.0, Color("#ff8a2a"))
	if ink:
		return
	_dot(Vector2(30, -48), 2.4, EYE)
	_dot(Vector2(29.2, -48.8), 0.8, Color.WHITE)
	_dot(Vector2(27, -40), 2.8, Color(1, 0.5, 0.5, 0.4))


func _ob_ring_fly(t: float, wk: float) -> void:
	_ob_ring(t, wk)
	_ob_ringhead(t, wk)


func _ob_goose(t: float, wk: float) -> void:
	var st := sin(t * 8.0) * 5.0 * wk
	var orange := Color("#ff9f1c")
	_line(Vector2(-4, -14), Vector2(-4 + st, -3), orange, 3.0)
	_line(Vector2(6, -14), Vector2(6 - st, -3), orange, 3.0)
	_ell(Vector2(-1 + st, -2), 6.0, 3.0, orange)
	_ell(Vector2(9 - st, -2), 6.0, 3.0, orange)
	var white := Color("#fbfbf8")
	_poly(PackedVector2Array([Vector2(-22, -28), Vector2(-36, -38), Vector2(-24, -16)]), white)
	_ell(Vector2(-2, -24), 24.0, 14.0, white)
	_cap(Vector2(12, -30), Vector2(18, -58), 6.5, white)
	_c(Vector2(20, -62), 9.5, white)
	if sin(t * 2.3) > 0.8:
		_poly(PackedVector2Array([Vector2(26, -66), Vector2(39, -69), Vector2(27, -61)]), orange)
		_poly(PackedVector2Array([Vector2(26, -60), Vector2(37, -55), Vector2(27, -57)]), orange)
	else:
		_poly(PackedVector2Array([Vector2(26, -65), Vector2(39, -62), Vector2(26, -58)]), orange)
	_poly(PackedVector2Array([Vector2(7, -38), Vector2(25, -40), Vector2(15, -27)]), Color("#3d8bff"))
	if ink:
		return
	_dot(Vector2(22, -65), 2.2, EYE)
	_dot(Vector2(21.3, -65.8), 0.8, Color.WHITE)
	_oval(Vector2(-6, -25), 13.0, 7.0, _g(Color("#e9e6e0")))
	var dot := _g(Color.WHITE)
	_dot(Vector2(13, -36), 1.6, dot)
	_dot(Vector2(19, -37), 1.6, dot)
	_dot(Vector2(16, -32), 1.4, dot)
	_dot(Vector2(21, -58), 2.4, Color(1, 0.5, 0.55, 0.45))


func _ob_apples(_t: float, _wk: float) -> void:
	_c(Vector2(-16, -44), 9.0, Color("#ff4d5a"))
	_c(Vector2(12, -45), 9.0, Color("#8fd14f"))
	_c(Vector2(25, -42), 8.0, Color("#ff4d5a"))
	_c(Vector2(-2, -49), 10.0, Color("#ff4d5a"))
	if ink:
		return
	var stem := _g(Color("#7f5434"))
	draw_line(Vector2(-2, -58), Vector2(0, -63), stem, 2.0)
	_oval(Vector2(4, -62), 4.0, 2.2, _g(Color("#4f9a3c")))
	_dot(Vector2(-6, -50), 1.7, EYE)
	_dot(Vector2(2, -50), 1.7, EYE)
	draw_arc(Vector2(-2, -47), 2.6, 0.4, PI - 0.4, 6, EYE, 1.5)
	_dot(Vector2(-19, -47), 2.4, Color(1, 1, 1, 0.5))
	_dot(Vector2(9, -48), 2.4, Color(1, 1, 1, 0.5))


func _ob_barrow(_t: float, _wk: float) -> void:
	var wood := Color("#a8743f")
	_line(Vector2(-42, -36), Vector2(-18, -28), wood, 5.0)
	_line(Vector2(-20, -24), Vector2(-24, -1), wood, 5.0)
	_poly(PackedVector2Array([Vector2(-28, -42), Vector2(34, -42), Vector2(22, -18), Vector2(-14, -18)]), Color("#ff6b5a"))
	_rrect(Rect2(-31, -45, 68, 7), 3.5, Color("#e8463f"))
	_c(Vector2(24, -12), 12.0, TIRE)
	_c(Vector2(24, -12), 4.5, Color("#c9c3d6"))
	if ink:
		return
	draw_line(Vector2(-16, -34), Vector2(22, -34), Color(1, 1, 1, 0.35), 3.0)
	_dot(Vector2(4, -26), 4.0, _g(Color("#ffd23f")))
	for i in 5:
		var a := TAU * float(i) / 5.0
		_dot(Vector2(4, -26) + Vector2(cos(a), sin(a)) * 5.0, 2.6, _g(Color("#fffaf0")))
	_dot(Vector2(4, -26), 2.2, _g(Color("#ffd23f")))


func _ob_apple(_t: float, green: float) -> void:
	_c(Vector2(0, -9), 9.0, Color("#8fd14f") if green > 0.5 else Color("#ff4d5a"))
	if ink:
		return
	draw_line(Vector2(0, -18), Vector2(1, -22), _g(Color("#7f5434")), 2.0)
	_dot(Vector2(-3, -12), 2.4, Color(1, 1, 1, 0.5))


func _ob_hay(_t: float, _wk: float) -> void:
	_rrect(Rect2(-30, -50, 44, 50), 14.0, Color("#e2b046"))
	_c(Vector2(12, -25), 25.0, Color("#f2cc62"))
	if ink:
		return
	var spiral := _g(Color("#d29f36"))
	draw_arc(Vector2(12, -25), 7.0, 0.0, TAU, 12, spiral, 2.5)
	draw_arc(Vector2(12, -25), 15.0, 0.6, TAU - 0.4, 14, spiral, 2.5)
	draw_line(Vector2(-14, -50), Vector2(-14, 0), _g(Color("#d9534f")), 3.0)
	var straw := _g(Color("#c99a34"))
	draw_line(Vector2(-26, -30), Vector2(-36, -34), straw, 2.0)
	draw_line(Vector2(-26, -14), Vector2(-37, -12), straw, 2.0)
	draw_line(Vector2(20, -48), Vector2(26, -55), straw, 2.0)
	if _season() == "snow":
		_oval(Vector2(-6, -49), 24.0, 6.0, _g(Color("#fbfdff")))


func _ob_chick(t: float, wk: float) -> void:
	var hop := -absf(sin(t * 4.0)) * 3.0
	var orange := Color("#ff9f1c")
	_line(Vector2(-3, -3), Vector2(-3, 0), orange, 2.0)
	_line(Vector2(3, -3), Vector2(3, 0), orange, 2.0)
	_c(Vector2(-1, -21 + hop), 3.0, Color("#ffe14a"))
	_c(Vector2(0, -11 + hop), 10.0, Color("#ffe14a"))
	_poly(PackedVector2Array([Vector2(8, -13 + hop), Vector2(15, -11 + hop), Vector2(8, -9 + hop)]), orange)
	if ink:
		return
	_dot(Vector2(4, -14 + hop), 1.8, EYE)
	_dot(Vector2(3.5, -14.6 + hop), 0.6, Color.WHITE)
	var flap := absf(sin(t * 14.0)) * 3.0 * wk
	_oval(Vector2(-3, -10 + hop - flap), 5.0, 3.5, _g(Color("#ffd23f")))
	_dot(Vector2(3, -9 + hop), 2.0, Color(1, 0.5, 0.5, 0.4))


func _ob_pumpkin(_t: float, _wk: float) -> void:
	_ell(Vector2(-16, -22), 16.0, 21.0, Color("#f08a24"))
	_ell(Vector2(16, -22), 16.0, 21.0, Color("#f08a24"))
	_ell(Vector2(0, -23), 18.0, 23.0, Color("#ff9f3a"))
	_cap(Vector2(0, -44), Vector2(4, -53), 4.0, Color("#5a8a3a"))
	_ell(Vector2(-12, -46), 10.0, 5.0, Color("#6fb64a"))
	if ink:
		return
	var rib := _g(Color("#e47b1c"))
	draw_line(Vector2(-14, -38), Vector2(-14, -6), rib, 2.0)
	draw_line(Vector2(14, -38), Vector2(14, -6), rib, 2.0)
	draw_arc(Vector2(10, -50), 5.0, 0.0, 4.5, 10, _g(Color("#5a8a3a")), 2.0)
	_eyes(-26.0, 8.0, 5.0)
	_smile(Vector2(0, -18), 6.0, 2.5)
	_blush(-16.0, 15.0, 4.0)
	if _season() == "snow":
		_oval(Vector2(0, -42), 18.0, 5.0, _g(Color("#fbfdff")))


func _ob_mud(t: float, _wk: float) -> void:
	var snow := _season() == "snow"
	var mud := Color("#eef6ff") if snow else Color("#9a6b45")
	_ell(Vector2(0, -2), 52.0, 13.0, mud)
	_ell(Vector2(-30, -4), 22.0, 9.0, mud)
	_ell(Vector2(32, 0), 22.0, 9.0, mud)
	if ink:
		return
	_oval(Vector2(-6, -3), 40.0, 7.0, _g(mud.lightened(0.15)))
	if snow:
		return
	for i in 2:
		var b := fmod(t * 0.8 + float(i) * 0.5, 1.0)
		var p := Vector2(-34.0 + 64.0 * float(i), -3.0)
		draw_arc(p, 2.0 + 3.5 * b, 0.0, TAU, 10, Color(0.35, 0.22, 0.14, 0.6 * (1.0 - b)), 1.5)


func _ob_pig(_t: float, _wk: float) -> void:
	var pink := Color("#ffb6c8")
	_ell(Vector2(0, -20), 22.0, 17.0, pink)
	_ell(Vector2(-11, -6), 7.0, 5.0, Color("#ff9fb6"))
	_ell(Vector2(11, -6), 7.0, 5.0, Color("#ff9fb6"))
	_poly(PackedVector2Array([Vector2(-16, -50), Vector2(-24, -66), Vector2(-5, -57)]), Color("#ff9fb6"))
	_poly(PackedVector2Array([Vector2(16, -50), Vector2(24, -66), Vector2(5, -57)]), Color("#ff9fb6"))
	_c(Vector2(0, -44), 17.0, Color("#ffc4d3"))
	_ell(Vector2(0, -39), 8.5, 6.0, Color("#ff9fb6"))
	if ink:
		return
	var nos := _g(Color("#c25c78"))
	_dot(Vector2(-3, -39), 1.8, nos)
	_dot(Vector2(3, -39), 1.8, nos)
	draw_arc(Vector2(-7, -48), 3.0, PI + 0.5, TAU - 0.5, 8, EYE, 2.0)
	draw_arc(Vector2(7, -48), 3.0, PI + 0.5, TAU - 0.5, 8, EYE, 2.0)
	_dot(Vector2(-12, -40), 3.0, Color(1, 0.4, 0.5, 0.45))
	_dot(Vector2(12, -40), 3.0, Color(1, 0.4, 0.5, 0.45))
	var spot := _g(Color("#f2f8ff") if _season() == "snow" else Color("#9a6b45"))
	_oval(Vector2(-9, -17), 6.0, 4.0, spot)
	_oval(Vector2(12, -25), 4.0, 3.0, spot)
	_oval(Vector2(10, -51), 3.5, 2.5, spot)


func _ob_sheep(t: float, wk: float) -> void:
	var ph := t * 8.0
	var bob := -absf(sin(ph)) * 2.5 * wk
	var lxs: Array[float] = [-17.0, -7.0, 8.0, 17.0]
	for i in 4:
		var sw := sin(ph + (0.0 if i % 2 == 0 else PI)) * 5.0 * wk
		_line(Vector2(lxs[i], -14 + bob), Vector2(lxs[i] + sw, -2), Color("#4a4058"), 4.5)
	var wool := Color("#fbf8f2")
	for q: Vector3 in [Vector3(-18, -28, 13), Vector3(-4, -34, 15), Vector3(12, -30, 13), Vector3(0, -22, 14), Vector3(-15, -19, 11), Vector3(14, -19, 11)]:
		_c(Vector2(q.x, q.y + bob), q.z, wool)
	var hp := Vector2(28, -32 + bob)
	_ell(hp + Vector2(-8, -6), 6.0, 3.5, Color("#4a4058"))
	_ell(hp, 9.0, 11.0, Color("#4a4058"))
	_c(hp + Vector2(-2, -10), 7.0, wool)
	_poly(PackedVector2Array([hp + Vector2(-3, -15), hp + Vector2(-11, -21), hp + Vector2(-10, -11)]), Color("#ff6b9a"))
	_poly(PackedVector2Array([hp + Vector2(-3, -15), hp + Vector2(5, -22), hp + Vector2(4, -11)]), Color("#ff6b9a"))
	_c(Vector2(19, -20 + bob), 4.0, Color("#ffd23f"))
	if ink:
		return
	_dot(hp + Vector2(-3, -1), 2.2, Color.WHITE)
	_dot(hp + Vector2(4, -1), 2.2, Color.WHITE)
	_dot(hp + Vector2(-3, -0.5), 1.1, EYE)
	_dot(hp + Vector2(4, -0.5), 1.1, EYE)
	_dot(hp + Vector2(0, 6), 1.6, _g(Color("#ff8fab")))
	_dot(hp + Vector2(-3, -15), 2.2, _g(Color("#ff4d8a")))
	_dot(Vector2(-8, -38 + bob), 4.0, Color(1, 1, 1, 0.6))


func _ob_block(_t: float, ci: float) -> void:
	var cols: Array[Color] = [Color("#ff4d5a"), Color("#3d8bff"), Color("#ffd23f"), Color("#3cb44a")]
	var letters: Array[String] = ["А", "Б", "В", "Г"]
	var i := int(ci) % 4
	_rrect(Rect2(-14, -28, 28, 28), 5.0, cols[i])
	if ink:
		return
	_rbox(Rect2(-10, -24, 20, 20), 3.0, _g(cols[i].lightened(0.3)))
	if ui_font:
		draw_string(ui_font, Vector2(-14, -7), letters[i], HORIZONTAL_ALIGNMENT_CENTER, 28.0, 19, _g(cols[i].darkened(0.35)))


func _ob_barrier(t: float, _wk: float) -> void:
	var leg := Color("#5b5f73")
	_line(Vector2(-32, -1), Vector2(-28, -30), leg, 5.0)
	_line(Vector2(32, -1), Vector2(28, -30), leg, 5.0)
	_rrect(Rect2(-40, -4, 16, 5), 2.0, leg)
	_rrect(Rect2(24, -4, 16, 5), 2.0, leg)
	_rrect(Rect2(-44, -44, 88, 18), 5.0, Color("#fffaf0"))
	var on := fmod(t * 1.6, 1.0) < 0.5
	_rrect(Rect2(-6, -58, 12, 14), 4.0, Color("#ffe14a") if on else Color("#d99a1a"))
	_c(Vector2(0, -35), 10.0, Color("#ffd23f"))
	if ink:
		return
	var red := _g(Color("#ff4d5a"))
	for x: float in [-34.0, -20.0, 18.0, 32.0]:
		_fill(PackedVector2Array([Vector2(x, -43), Vector2(x + 9, -43), Vector2(x + 3, -27), Vector2(x - 6, -27)]), red)
	_dot(Vector2(-3.5, -37), 1.6, EYE)
	_dot(Vector2(3.5, -37), 1.6, EYE)
	draw_arc(Vector2(0, -35), 4.0, 0.4, PI - 0.4, 8, EYE, 1.6)
	if on:
		var fade := 1.0 - fog_k
		_dot(Vector2(0, -51), 22.0, Color(1, 0.85, 0.3, (0.22 + 0.45 * night) * fade))
		_dot(Vector2(-2, -54), 2.5, Color(1, 1, 1, 0.8))


func _ob_bpos(j: int, t: float) -> Vector2:
	var b: Vector2 = OB_BAL[j]
	return b + Vector2(sin(t * 1.4 + float(j) * 1.7) * 4.0, sin(t * 1.9 + float(j)) * 2.0)


func _ob_giftbox(t: float, _wk: float) -> void:
	for j in 4:
		_line(Vector2(0, -21), _ob_bpos(j, t), Color(0.42, 0.36, 0.5, 0.8), 1.8)
	_rrect(Rect2(-13, -22, 26, 22), 4.0, Color("#c084fc"))
	_c(Vector2(-5, -24), 4.5, Color("#ffd23f"))
	_c(Vector2(5, -24), 4.5, Color("#ffd23f"))
	if ink:
		return
	draw_rect(Rect2(-3, -22, 6, 22), _g(Color("#ffd23f")))


func _ob_balloon(t: float, ci: float) -> void:
	var cols: Array[Color] = [Color("#ff4d5a"), Color("#3d8bff"), Color("#ffd23f"), Color("#3cb44a")]
	var c := cols[int(ci) % 4]
	_poly(PackedVector2Array([Vector2(-3.5, 0), Vector2(3.5, 0), Vector2(0, -5)]), c)
	_ell(Vector2(0, -20), 14.0, 17.0, c)
	if ink:
		return
	_oval(Vector2(-5, -26), 4.0, 6.5, Color(1, 1, 1, 0.55))
	if int(ci) == 2:
		_dot(Vector2(-4, -21), 1.8, EYE)
		_dot(Vector2(4, -21), 1.8, EYE)
		draw_arc(Vector2(0, -18), 3.5, 0.4, PI - 0.4, 8, EYE, 1.6)
		_dot(Vector2(-8, -16), 2.4, Color(1, 0.45, 0.5, 0.45))
		_dot(Vector2(8, -16), 2.4, Color(1, 0.45, 0.5, 0.45))


func _ob_snowman(_t: float, head_only: float) -> void:
	var hc := Vector2(0, -62)
	var twig := Color("#8a5a36")
	if head_only > 0.5:
		hc = Vector2(0, -18)
	else:
		_line(Vector2(-18, -34), Vector2(-40, -50), twig, 3.5)
		_line(Vector2(-33, -45), Vector2(-37, -56), twig, 3.0)
		_line(Vector2(18, -34), Vector2(40, -48), twig, 3.5)
		_c(Vector2(0, -24), 25.0, Color.WHITE)
	_c(hc, 17.0, Color("#f8fbff"))
	_poly(PackedVector2Array([hc + Vector2(-11, -12), hc + Vector2(11, -12), hc + Vector2(8, -28), hc + Vector2(-8, -28)]), Color("#3d8bff"))
	_rrect(Rect2(hc.x - 15, hc.y - 15, 30, 5), 2.0, Color("#2f6fd6"))
	if head_only < 0.5:
		_rrect(Rect2(-17, -48, 34, 9), 4.5, Color("#ff4d5a"))
		_rrect(Rect2(6, -46, 9, 20), 4.0, Color("#ff4d5a"))
	if ink:
		return
	if head_only < 0.5:
		_oval(Vector2(5, -12), 17.0, 8.0, _g(Color("#e4eef8")))
		_dot(Vector2(0, -28), 2.6, EYE)
		_dot(Vector2(0, -17), 2.6, EYE)
		var stripe := _g(Color("#fffaf0"))
		draw_line(Vector2(-8, -48), Vector2(-8, -39), stripe, 2.0)
		draw_line(Vector2(2, -48), Vector2(2, -39), stripe, 2.0)
	_dot(hc + Vector2(-6, -3), 2.6, EYE)
	_dot(hc + Vector2(6, -3), 2.6, EYE)
	_dot(hc + Vector2(-6.8, -3.8), 0.9, Color.WHITE)
	_dot(hc + Vector2(5.2, -3.8), 0.9, Color.WHITE)
	_fill(PackedVector2Array([hc + Vector2(0, 0), hc + Vector2(0, 5), hc + Vector2(15, 3)]), _g(Color("#ff8a2a")))
	draw_arc(hc + Vector2(0, 5), 5.0, 0.5, PI - 0.5, 8, EYE, 1.8)
	_dot(hc + Vector2(-10, 3), 2.6, Color(1, 0.45, 0.5, 0.45))
	_dot(hc + Vector2(10, 3), 2.6, Color(1, 0.45, 0.5, 0.45))


func _ob_cone(_t: float, _wk: float) -> void:
	_d_cone()
