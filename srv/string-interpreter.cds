using {de.magpasulke as my} from '../db/string-interpreter-model';

type Interpretation {
    targetField : String(15);
    rule        : String(40);
    kind        : my.RuleType;
    value       : String; // empty when no rule matched
}

type InterpretationResult {
    input   : String;
    ruleset : UUID;
    results : many Interpretation;
}

service StringInterpreterService {
    entity RulesetHeaders as projection on my.RulesetHeaders
        actions {
            action executeRuleset( @mandatory stringToBeInterpreted: String) returns InterpretationResult;
        };

    entity RulesetItems   as projection on my.RulesetItems;
}
