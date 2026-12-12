import { _decorator, Camera, Canvas, Color, Component, game, input, Input, Label, Layers, Node, UITransform } from 'cc';
const { ccclass } = _decorator;
@ccclass('Counter')
export class Counter extends Component {
    private count = 0;
    private label!: Label;
    onLoad() {
        const ui = new Node('Canvas');
        ui.layer = Layers.Enum.UI_2D;
        this.node.addChild(ui);
        ui.addComponent(UITransform).setContentSize(960, 640);
        const canvas = ui.addComponent(Canvas);
        const cameraNode = new Node('Camera');
        ui.addChild(cameraNode);
        cameraNode.setPosition(0, 0, 1000);
        const camera = cameraNode.addComponent(Camera);
        camera.projection = Camera.ProjectionType.ORTHO;
        camera.visibility = Layers.Enum.UI_2D;
        camera.clearFlags = Camera.ClearFlag.ALL;
        camera.clearColor = new Color(30, 42, 58, 255);
        canvas.cameraComponent = camera;
        const text = new Node('Count');
        text.layer = Layers.Enum.UI_2D;
        ui.addChild(text);
        this.label = text.addComponent(Label);
        this.label.fontSize = 48;
        this.renderCount();
    }
    onEnable() { input.on(Input.EventType.TOUCH_END, this.increment, this); }
    onDisable() { input.off(Input.EventType.TOUCH_END, this.increment, this); }
    private increment() { this.count++; this.renderCount(); }
    private renderCount() {
        this.label.string = 'Count: ' + this.count;
        game.canvas?.setAttribute('aria-label', this.label.string);
    }
}
