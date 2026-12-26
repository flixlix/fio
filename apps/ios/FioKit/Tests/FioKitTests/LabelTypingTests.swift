import FioKit
import Testing

struct LabelTypingTests {
    @Test(arguments: [
        ("tomadas cozinha\n", "tomadas cozinha"),
        ("tomadas coz\ninha", "tomadas cozinha"),
        ("tomadas \n", "tomadas cozinha"),
        ("\n cozinha", "tomadas cozinha"),
        ("\n", "tomadas cozinha"),
        ("\n", ""),
    ])
    func nextKeepsTheLabel(new: String, old: String) {
        let typing = LabelTyping(new, over: old)
        #expect(typing.label == old)
        #expect(typing.goesOn)
    }

    @Test func nextKeepsAWordThePhoneCorrects() {
        let typing = LabelTyping("Quarto\n", over: "Quatro")
        #expect(typing.label == "Quarto")
        #expect(typing.goesOn)
    }

    @Test func pastedLinesBecomeOne() {
        for (new, label) in [("Quarto\nSala", "Quarto Sala"), ("a\nb\r\nc\n", "a b c"), ("Forno ", "Forno ")] {
            let typing = LabelTyping(new, over: "")
            #expect(typing.label == label)
            #expect(!typing.goesOn)
        }
    }
}
