extends Node2D

var count: int = 0

func _ready() -> void:
	$Button.pressed.connect(increment)
	print("COUNTER_READY")

func increment() -> void:
	count += 1
	$Button.text = "Count: %d" % count
