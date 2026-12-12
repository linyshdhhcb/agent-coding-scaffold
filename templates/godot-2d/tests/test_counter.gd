extends SceneTree

func _initialize() -> void:
	call_deferred("run_test")

func run_test() -> void:
	var scene = load("res://main.tscn").instantiate()
	root.add_child(scene)
	var button: Button = scene.get_node("Button")
	button.pressed.emit()
	button.pressed.emit()
	if scene.count != 2 or button.text != "Count: 2":
		push_error("Two clicks must show Count: 2")
		quit(1)
		return
	print("COUNTER_TEST_OK")
	quit(0)
